<?php
// Ends the session of the token in the request. Answers success even without a valid session:
// the app forgets its token either way.
require "auth.php";

$token = bearer_token();
if ($token !== "") {
    $hash = hash("sha256", $token);
    $stmt = $conn->prepare("DELETE FROM sessions WHERE token_hash = ?");
    $stmt->bind_param("s", $hash);
    $stmt->execute();
}
echo json_encode(["success" => true]);
