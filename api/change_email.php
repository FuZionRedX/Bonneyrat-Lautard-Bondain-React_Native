<?php
// Changes the logged-in user's email (GDPR art. 16: rectification).
//   POST {"password": current password, "new_email": "...", "code": "123456" from send_code.php}
// Favourites, meal history and sessions follow through ON UPDATE CASCADE, so the app stays logged in.
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);
$newEmail = trim($data["new_email"] ?? "");

if (!password_verify($data["password"] ?? "", get_password_hash($conn, $email) ?? "")) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_password"]));
}

if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["success" => false, "error" => "invalid_email"]);
    exit;
}

if (strcasecmp($newEmail, $email) !== 0 && get_password_hash($conn, $newEmail) !== null) {
    http_response_code(409);
    die(json_encode(["success" => false, "error" => "email_taken"]));
}

// Checked last: a wrong password or a taken email does not use up the code.
if (!check_code($conn, $email, (string)($data["code"] ?? ""))) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_code"]));
}

$stmt = $conn->prepare("UPDATE users SET email = ? WHERE email = ?");
$stmt->bind_param("ss", $newEmail, $email);
echo json_encode(["success" => $stmt->execute()]);
