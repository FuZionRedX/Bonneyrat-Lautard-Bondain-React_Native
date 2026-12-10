<?php
require "auth.php";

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

$hash = password_hash($newPassword, PASSWORD_DEFAULT);
$stmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
$stmt->bind_param("ss", $hash, $email);
$ok = $stmt->execute();

echo json_encode(["success" => $ok]);
