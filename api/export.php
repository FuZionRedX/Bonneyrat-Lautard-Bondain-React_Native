<?php
// Everything stored about the logged-in user, as JSON (GDPR art. 15 and 20: access and portability).
// The password hash and session tokens are left out: they are secrets, not the user's data.
require "auth.php";

$email = require_user($conn);

function rows(mysqli $conn, string $sql, string $email): array {
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
}

$profile = rows($conn, "SELECT email, full_name, age, gender, height, weight, goal, dark_mode, language, consent_at FROM users WHERE email = ?", $email)[0] ?? null;
$history = rows($conn, "SELECT saved_at, meal_ids FROM meal_history WHERE user_email = ? ORDER BY saved_at", $email);
foreach ($history as &$entry) $entry["meal_ids"] = json_decode($entry["meal_ids"], true);
unset($entry);

echo json_encode([
    "exported_at" => date("c"),
    "profile" => $profile,
    "meal_history" => $history,
    "favorite_recipe_ids" => array_map("intval", array_column(rows($conn, "SELECT recipe_id FROM favorite_recipes WHERE user_email = ? ORDER BY created_at", $email), "recipe_id")),
    "logged_in_devices" => array_column(rows($conn, "SELECT expires_at FROM sessions WHERE user_email = ? ORDER BY expires_at", $email), "expires_at"),
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
