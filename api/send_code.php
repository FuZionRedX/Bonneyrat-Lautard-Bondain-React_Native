<?php
// Emails a 6-digit code to the logged-in user's address. change_password.php and
// change_email.php need it: it proves the user can read the account's mailbox.
//   POST {}
require "auth.php";
require "mail.php";

$email = require_user($conn);

$code = sprintf("%06d", random_int(0, 999999));
$hash = hash("sha256", $code);
$minutes = CODE_MINUTES;
// One code per user: a new request replaces the old one and resets the attempts.
$stmt = $conn->prepare("REPLACE INTO password_codes (user_email, code_hash, expires_at, attempts) VALUES (?, ?, NOW() + INTERVAL ? MINUTE, 0)");
$stmt->bind_param("ssi", $email, $hash, $minutes);
$stmt->execute();

$sent = send_mail(
    $email,
    "VitalSync verification code",
    "Your VitalSync code is: $code\n\n"
    . "It expires in $minutes minutes. If you did not ask for it, change your password: someone may be using your account.",
);
if (!$sent) {
    http_response_code(502);
    die(json_encode(["success" => false, "error" => "mail_failed"]));
}
echo json_encode(["success" => true]);
