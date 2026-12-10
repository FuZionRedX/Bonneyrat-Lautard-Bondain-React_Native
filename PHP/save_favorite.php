<?php
// Adds or removes one favourite recipe.
//   POST {"recipe_id": 123, "favorite": true|false}
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);
$email = require_user($conn);
$recipeId = (int)($data["recipe_id"] ?? 0);


if ($recipeId <= 0) {
    echo json_encode(["success" => false, "error" => "invalid_fields"]);
    exit;
}

$stmt = $conn->prepare(
    empty($data["favorite"])
        ? "DELETE FROM favorite_recipes WHERE user_email = ? AND recipe_id = ?"
        : "INSERT IGNORE INTO favorite_recipes (user_email, recipe_id) VALUES (?, ?)"
);
$stmt->bind_param("si", $email, $recipeId);

echo json_encode(["success" => $stmt->execute()]);
