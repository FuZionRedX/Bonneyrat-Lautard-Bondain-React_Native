<?php
// Emails a 6-digit code to the logged-in user's address. verify_code.php checks it, then
// change_password.php or change_email.php use it up: it proves the user reads the account's mailbox.
//   POST {}
require "auth.php";
require "mail.php";

$email = require_user($conn);

// The last code was sent less than CODE_RESEND_SECONDS ago (it expires CODE_MINUTES after sending).
$wait = CODE_MINUTES * 60 - CODE_RESEND_SECONDS;
$stmt = $conn->prepare("SELECT 1 FROM password_codes WHERE user_email = ? AND expires_at > NOW() + INTERVAL ? SECOND");
$stmt->bind_param("si", $email, $wait);
$stmt->execute();
if ($stmt->get_result()->fetch_row()) {
    http_response_code(429);
    die(json_encode(["success" => false, "error" => "too_soon"]));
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
    "VitalSync verification code",
    "Your VitalSync code is: $code\n\n"
    . "It expires in $minutes minutes. If you did not ask for it, change your password: someone may be using your account.",
);
if (!$sent) {
    http_response_code(502);
    die(json_encode(["success" => false, "error" => "mail_failed"]));
}
echo json_encode(["success" => true]);
