<?php
// Step 1 of a password change: checks the current password, then emails a 6-digit code
// to the account's address. Step 2 is change_password.php, which needs that code.
//   POST {"password": current password}
require "auth.php";
require "mail.php";

const CODE_MINUTES = 10;

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);

if (!password_verify($data["password"] ?? "", get_password_hash($conn, $email) ?? "")) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_password"]));
}

$code = sprintf("%06d", random_int(0, 999999));
$hash = hash("sha256", $code);
$minutes = CODE_MINUTES;
// One code per user: a new request replaces the old one and resets the attempts.
$stmt = $conn->prepare("REPLACE INTO password_codes (user_email, code_hash, expires_at, attempts) VALUES (?, ?, NOW() + INTERVAL ? MINUTE, 0)");
$stmt->bind_param("ssi", $email, $hash, $minutes);
$stmt->execute();

$sent = send_mail(
    $email,
    "VitalSync password change code",
    "Your VitalSync code is: $code\n\n"
    . "It expires in $minutes minutes. If you did not ask to change your password, change it now: someone knows it.",
);
if (!$sent) {
    http_response_code(502);
    die(json_encode(["success" => false, "error" => "mail_failed"]));
}
echo json_encode(["success" => true]);
