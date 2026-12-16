<?php
// Account checks shared by the endpoints that read or change a user's data.
// The app logs in once with email + password and gets a session token back;
// every later request sends "Authorization: Bearer <token>" instead of the password.
require_once __DIR__ . "/config.php";

const SESSION_DAYS = 30;
// Meal plans older than this are deleted (the app shows the last 7 days); stated in the privacy policy.
const HISTORY_DAYS = 90;

// Returns the stored password hash for $email, or null when no such user exists.
// Google accounts have no password: they get "", which password_verify() never accepts.
function get_password_hash(mysqli $conn, string $email): ?string {
    $stmt = $conn->prepare("SELECT COALESCE(password, '') AS password FROM users WHERE email = ? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? $row["password"] : null;
}

// Starts a session for $email and returns its token. Only a SHA-256 hash is stored,
// so a copy of the database does not give anyone a working token.
function create_session(mysqli $conn, string $email): string {
    purge_old_data($conn);
    $token = bin2hex(random_bytes(32));
    $hash = hash("sha256", $token);
    $days = SESSION_DAYS;
    $stmt = $conn->prepare("INSERT INTO sessions (token_hash, user_email, expires_at) VALUES (?, ?, NOW() + INTERVAL ? DAY)");
    $stmt->bind_param("ssi", $hash, $email, $days);
    $stmt->execute();
    return $token;
}

// Sign-in with a provider that has verified the user owns $email (Google, GitHub): returns a session token.
// First sign-in for this email: creates the account with no password and only the provider's name.
// It holds no health data yet, so consent_at stays NULL and the app asks for consent (ConsentGate)
// before the profile is filled in. An existing account with this email is simply logged in.
function provider_login(mysqli $conn, string $email, string $name): string {
    if (get_password_hash($conn, $email) === null) {
        // IGNORE: if two sign-ins race, the second one finds the account the first created.
        $stmt = $conn->prepare("INSERT IGNORE INTO users (email, password, full_name) VALUES (?, NULL, ?)");
        $stmt->bind_param("ss", $email, $name);
        $stmt->execute();
    }
    return create_session($conn, $email);
}

// Storage limitation (GDPR art. 5): drops expired sessions and codes, and old meal plans of every user.
// Run at each login and sign-up, which is often enough for this app.
function purge_old_data(mysqli $conn): void {
    $conn->query("DELETE FROM sessions WHERE expires_at <= NOW()");
    $conn->query("DELETE FROM password_codes WHERE expires_at <= NOW()");
    $days = HISTORY_DAYS;
    $stmt = $conn->prepare("DELETE FROM meal_history WHERE saved_at < NOW() - INTERVAL ? DAY");
    $stmt->bind_param("i", $days);
    $stmt->execute();
}

// The token from the Authorization header, or "" when there is none.
function bearer_token(): string {
    $header = $_SERVER["HTTP_AUTHORIZATION"] ?? $_SERVER["REDIRECT_HTTP_AUTHORIZATION"] ?? "";
    if ($header === "" && function_exists("getallheaders")) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, "Authorization") === 0) $header = $value;
        }
    }
    return preg_match('/^Bearer\s+([0-9a-f]{64})$/i', trim($header), $m) ? strtolower($m[1]) : "";
}

// The email of the session in the request, or null when there is no valid session.
// A valid session is extended, so a user who opens the app at least once a month stays logged in.
function current_user(mysqli $conn): ?string {
    $token = bearer_token();
    if ($token === "") return null;
    $hash = hash("sha256", $token);
    $stmt = $conn->prepare("SELECT user_email FROM sessions WHERE token_hash = ? AND expires_at > NOW() LIMIT 1");
    $stmt->bind_param("s", $hash);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) return null;
    $days = SESSION_DAYS;
    $stmt = $conn->prepare("UPDATE sessions SET expires_at = NOW() + INTERVAL ? DAY WHERE token_hash = ?");
    $stmt->bind_param("is", $days, $hash);
    $stmt->execute();
    return $row["user_email"];
}

// Email codes from send_code.php: valid this long, and this many wrong tries (a 6-digit code is guessable).
const CODE_MINUTES = 10;
const MAX_CODE_ATTEMPTS = 5;
// Seconds before another code can be sent, so the mailbox is not flooded.
const CODE_RESEND_SECONDS = 60;

// True when $code is the live code emailed to $email; with $useUp it is then deleted.
// A wrong code counts as a try; after MAX_CODE_ATTEMPTS the user must ask for a new one.
function check_code(mysqli $conn, string $email, string $code, bool $useUp = true): bool {
    $stmt = $conn->prepare("SELECT code_hash, attempts FROM password_codes WHERE user_email = ? AND expires_at > NOW()");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $ok = $row && $row["attempts"] < MAX_CODE_ATTEMPTS && hash_equals($row["code_hash"], hash("sha256", trim($code)));
    if ($ok && !$useUp) return true;
    $stmt = $conn->prepare($ok
        ? "DELETE FROM password_codes WHERE user_email = ?"
        : "UPDATE password_codes SET attempts = attempts + 1 WHERE user_email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    return $ok;
}

// The email of the logged-in user; stops the request with 401 when the session is missing or expired.
function require_user(mysqli $conn): string {
    $email = current_user($conn);
    if ($email === null) {
        http_response_code(401);
        die(json_encode(["success" => false, "error" => "unauthorized"]));
    }
    return $email;
}
