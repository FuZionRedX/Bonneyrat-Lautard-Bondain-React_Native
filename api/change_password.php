<?php
// Changes the logged-in user's password. The emailed code (send_code.php) stands in for the current
// password, so accounts made with Google or GitHub can set one too.
//   POST {"new_password": "...", "code": "123456"}
require "auth.php";

const MIN_PASSWORD_LENGTH = 8;

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);
$newPassword = (string)($data["new_password"] ?? "");

// Counts characters with PCRE (always built in): mbstring may be missing on the server.
if (preg_match_all("/./su", $newPassword) < MIN_PASSWORD_LENGTH) {
    echo json_encode(["success" => false, "error" => "weak_password"]);
    exit;
}

if (!check_code($conn, $email, (string)($data["code"] ?? ""))) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_code"]));
}

$hash = password_hash($newPassword, PASSWORD_DEFAULT);
$stmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
$stmt->bind_param("ss", $hash, $email);
$ok = $stmt->execute();

// Logs out every other device: whoever knew the old password loses access.
$current = hash("sha256", bearer_token());
$stmt = $conn->prepare("DELETE FROM sessions WHERE user_email = ? AND token_hash <> ?");
$stmt->bind_param("ss", $email, $current);
$stmt->execute();

echo json_encode(["success" => $ok]);
