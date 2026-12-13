<?php
require "auth.php";

$email = require_user($conn);

// Its sessions, favourites and meal history go with it (ON DELETE CASCADE).

$stmt = $conn->prepare("DELETE FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$ok = $stmt->execute();

echo json_encode([
    "success" => $ok && $stmt->affected_rows > 0
]);
