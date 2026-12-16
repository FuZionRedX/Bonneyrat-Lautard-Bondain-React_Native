<?php
// Step 2 of a password change (step 1: request_password_code.php emails the code).
//   POST {"password": current password, "new_password": "...", "code": "123456"}
require "auth.php";

const MAX_CODE_ATTEMPTS = 5;

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);
$newPassword = $data["new_password"] ?? "";

if (!password_verify($data["password"] ?? "", get_password_hash($conn, $email) ?? "")) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_password"]));
}

if ($newPassword === "") {
    echo json_encode(["success" => false, "error" => "missing_fields"]);
    exit;
}

$stmt = $conn->prepare("SELECT code_hash, attempts FROM password_codes WHERE user_email = ? AND expires_at > NOW()");
$stmt->bind_param("s", $email);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
// A 6-digit code is guessable: after MAX_CODE_ATTEMPTS wrong tries the user must ask for a new one.
if (!$row || $row["attempts"] >= MAX_CODE_ATTEMPTS
    || !hash_equals($row["code_hash"], hash("sha256", trim((string)($data["code"] ?? ""))))) {
    $stmt = $conn->prepare("UPDATE password_codes SET attempts = attempts + 1 WHERE user_email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_code"]));
}

$hash = password_hash($newPassword, PASSWORD_DEFAULT);
$stmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
$stmt->bind_param("ss", $hash, $email);
$ok = $stmt->execute();

$stmt = $conn->prepare("DELETE FROM password_codes WHERE user_email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();

echo json_encode(["success" => $ok]);
