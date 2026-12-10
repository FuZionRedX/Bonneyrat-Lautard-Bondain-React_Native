<?php
// Records the logged-in user's explicit consent to the processing of their health data (GDPR art. 9).
// Asked once to accounts created before sign-up had the consent checkbox.
require "auth.php";

$email = require_user($conn);
$stmt = $conn->prepare("UPDATE users SET consent_at = NOW() WHERE email = ?");
$stmt->bind_param("s", $email);
echo json_encode(["success" => $stmt->execute()]);
