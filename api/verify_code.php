<?php
// Checks the code from send_code.php before the app shows the new password or email form.
// The code stays valid for change_password.php or change_email.php; a wrong one counts as a try.
//   POST {"code": "123456"}
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);

if (!check_code($conn, $email, (string)($data["code"] ?? ""), false)) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "wrong_code"]));
}
echo json_encode(["success" => true]);
