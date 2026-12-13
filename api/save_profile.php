<?php
// Sign-up (no session: email + password, returns a token) or profile update (with a session).
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);

$email = trim($data["email"] ?? "");
$plainPassword = $data["password"] ?? "";
$fullName = trim($data["fullName"] ?? "");
$age = (int)($data["age"] ?? 0);
$gender = trim($data["gender"] ?? "");
$height = trim((string)($data["height"] ?? ""));
$weight = trim((string)($data["weight"] ?? ""));
$goal = trim($data["goal"] ?? "");
$darkmode = !empty($data["darkMode"]) ? 1 : 0;
// NULL = not chosen yet: the app keeps the device language.
$language = in_array($data["language"] ?? null, ["en", "fr", "es", "de"], true) ? $data["language"] : null;

// Logged in: update that account. Its email and password are not changed here.
$sessionEmail = current_user($conn);
$token = null;

// A token that is no longer valid must not turn the update into a sign-up ("email taken").
if ($sessionEmail === null && bearer_token() !== "") {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "unauthorized"]));
}

if ($sessionEmail === null && ($email === "" || $plainPassword === "")) {
    echo json_encode(["success" => false, "error" => "missing_fields"]);
    exit;
}

if ($sessionEmail === null) {
    if (get_password_hash($conn, $email) !== null) {
        http_response_code(409);
        echo json_encode(["success" => false, "error" => "email_taken"]);
        exit;
    }
    // Health data (age, height, weight) needs explicit consent (GDPR art. 9): no account without it.
    if (($data["consent"] ?? false) !== true) {
        echo json_encode(["success" => false, "error" => "consent_required"]);
        exit;
    }
    // New account. A plain INSERT (no upsert) fails on the unique email key if another sign-up wins the race.
    $hashedPassword = password_hash($plainPassword, PASSWORD_DEFAULT);
    $stmt = $conn->prepare(
        "INSERT INTO users (email, password, full_name, age, gender, height, weight, goal, dark_mode, language, consent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())"
    );
    $stmt->bind_param("sssissssis", $email, $hashedPassword, $fullName, $age, $gender, $height, $weight, $goal, $darkmode, $language);
    $isNew = true;
} else {
    $email = $sessionEmail;
    $isNew = false;
    $stmt = $conn->prepare(
        "UPDATE users
         SET full_name = ?, age = ?, gender = ?, height = ?, weight = ?, goal = ?, dark_mode = ?, language = ?
         WHERE email = ?"
    );
    $stmt->bind_param("sissssiss", $fullName, $age, $gender, $height, $weight, $goal, $darkmode, $language, $email);
}

$ok = $stmt->execute();
if ($ok && $isNew) $token = create_session($conn, $email);
echo json_encode(["success" => $ok, "token" => $token]);
