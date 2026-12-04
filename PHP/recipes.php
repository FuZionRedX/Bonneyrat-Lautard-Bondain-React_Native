<?php
// Recipes from FatSecret, grouped by meal category, in the app's Meal shape.
//   POST {"targets": {"breakfast": 500, ...}}  -> recipes under each category's kcal target
//   POST {"ids": {"breakfast": [123, ...], ...}} -> the recipes of saved plans
// Both answer {"breakfast": [Meal, ...], "lunch": [...], ...}.
//   POST {"detail": 123} -> one recipe with its steps, times and servings (the recipe page)
// Every mode takes an optional "lang" ("fr", "es", "de"): recipe text is machine-translated to it.
require "fatsecret.php";

// FatSecret recipe type searched for each app category. A recipe can have several types
// ("Lunch" and "Main Dish"), so it can show up in several categories: that is allowed.
const RECIPE_TYPES = [
    "breakfast" => "Breakfast",
    "lunch" => "Lunch",
    "dinner" => "Main Dish",
    "snack" => "Snack",
];
// Recipes kept per category: the app's combo search tries every group of up to 3,
// which grows fast (25 -> 2,600 groups, 50 -> 20,000) and runs on the phone.
const MAX_PER_CATEGORY = 25;
const MAX_IDS = 200; // one request never spends more than this much of the daily quota

$data = json_decode(file_get_contents("php://input"), true);
$lang = (string)($data["lang"] ?? "en");

if (isset($data["detail"])) {
    $id = (int)$data["detail"];
    if ($id <= 0) {
        http_response_code(400);
        die(json_encode(["error" => "invalid_fields"]));
    }
    $cache = fatsecret_cache_load();
    $detail = fatsecret_recipe_detail(fatsecret_get($cache, "recipe/v2", ["recipe_id" => $id])["recipe"]);

    // Name, the ingredient text the page shows (quantity line, else name) and every step.
    $texts = ["name" => $detail["name"]];
    foreach ($detail["ingredients"] as $i => $ing) $texts["i$i"] = $ing["quantity"] !== "" ? $ing["quantity"] : $ing["name"];
    foreach ($detail["directions"] as $i => $step) $texts["d$i"] = $step;
    $translated = translate_texts($cache, $texts, $lang);
    $detail["name"] = $translated["name"];
    foreach ($detail["ingredients"] as $i => $ing) {
        $detail["ingredients"][$i][$ing["quantity"] !== "" ? "quantity" : "name"] = $translated["i$i"];
    }
    foreach ($detail["directions"] as $i => $step) $detail["directions"][$i] = $translated["d$i"];

    fatsecret_cache_save($cache);
    echo json_encode($detail);
    exit;
}

$targets = $data["targets"] ?? null;
$ids = $data["ids"] ?? null;
if (!is_array($targets) && !is_array($ids)) {
    http_response_code(400);
    die(json_encode(["error" => "invalid_fields"]));
}

$cache = fatsecret_cache_load();
$now = time();
$result = [];

if (is_array($targets)) {
    foreach (RECIPE_TYPES as $category => $type) {
        $params = ["recipe_types" => $type, "must_have_images" => "true", "max_results" => MAX_PER_CATEGORY];
        $target = (int)($targets[$category] ?? 0);
        if ($target > 0) $params["calories.to"] = $target;
        $res = fatsecret_get($cache, "recipes/search/v3", $params);
        $result[$category] = [];
        foreach (fatsecret_list($res["recipes"]["recipe"] ?? null) as $r) {
            $meal = fatsecret_meal_from_search($r);
            $cache["recipes"][$meal["id"]] = ["meal" => $meal, "at" => $now];
            $result[$category][] = ["category" => $category] + $meal;
        }
    }
} else {
    $count = 0;
    foreach (RECIPE_TYPES as $category => $type) {
        $wanted = [];
        foreach (array_unique(array_map("intval", (array)($ids[$category] ?? []))) as $id) {
            if ($id > 0 && ++$count <= MAX_IDS) $wanted[] = $id;
        }
        $result[$category] = array_map(
            fn($meal) => ["category" => $category] + $meal,
            fatsecret_meals_by_id($cache, $wanted)
        );
    }
}

foreach ($result as $category => $meals) {
    $result[$category] = translate_meal_names($cache, $meals, $lang);
}

fatsecret_cache_save($cache);
echo json_encode($result);
