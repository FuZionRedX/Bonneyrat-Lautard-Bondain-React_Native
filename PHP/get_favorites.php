<?php
// The user's favourite FatSecret recipes, newest first.
//   POST {"email", "password"}                   -> [recipe id, ...]
//   POST {"email", "password", "details": true}  -> [Meal without category, ...] (names, kcal, photos)
//   with an optional "lang" ("fr", "es", "de") the names are machine-translated to it.
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);
$email = trim($data["email"] ?? "");

require_user($conn, $email, $data["password"] ?? "");

$stmt = $conn->prepare(
    "SELECT recipe_id FROM favorite_recipes WHERE user_email = ? ORDER BY created_at DESC"
);
$stmt->bind_param("s", $email);
$stmt->execute();
$ids = array_map(fn($row) => (int)$row["recipe_id"], $stmt->get_result()->fetch_all(MYSQLI_ASSOC));

if (empty($data["details"])) {
    echo json_encode($ids);
    exit;
}

require "fatsecret.php";
$cache = fatsecret_cache_load();
$meals = translate_meal_names($cache, fatsecret_meals_by_id($cache, $ids), (string)($data["lang"] ?? "en"));
fatsecret_cache_save($cache);
echo json_encode($meals);
