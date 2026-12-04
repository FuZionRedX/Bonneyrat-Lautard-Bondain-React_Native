<?php
// FatSecret Platform API client. The Client Secret stays on this server: the app never sees it,
// and FatSecret only hands out tokens to the IP addresses allowed in the FatSecret account.
require_once __DIR__ . "/config.php";
require_once __DIR__ . "/fatsecret_keys.php";
require_once __DIR__ . "/metric.php";
require_once __DIR__ . "/translate.php";

// Token and recipe details. FatSecret allows caching recipe data for 24 hours at most;
// only recipe ids may be kept longer (that is all meal_history stores).
const FATSECRET_CACHE_TTL = 86400;
define("FATSECRET_CACHE", sys_get_temp_dir() . "/health_app_fatsecret.json");

function fatsecret_cache_load(): array {
    $json = @file_get_contents(FATSECRET_CACHE);
    $cache = $json ? json_decode($json, true) : null;
    return is_array($cache) ? $cache : [];
}

function fatsecret_cache_save(array $cache): void {
    $now = time();
    $fresh = fn($entry) => $entry["at"] > $now - FATSECRET_CACHE_TTL;
    $cache["recipes"] = array_filter($cache["recipes"] ?? [], $fresh);
    foreach ($cache["translations"] ?? [] as $lang => $texts) {
        $cache["translations"][$lang] = array_filter($texts, $fresh);
    }
    file_put_contents(FATSECRET_CACHE, json_encode($cache), LOCK_EX);
}

// FatSecret reports errors as {"error": {...}}, often with HTTP 200.
function fatsecret_request(string $url, array $options): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, $options + [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15]);
    $body = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    $json = $body === false ? null : json_decode($body, true);
    if ($status !== 200 || !is_array($json) || isset($json["error"])) {
        throw new RuntimeException("FatSecret $url: HTTP $status $curlError " . substr((string)$body, 0, 300));
    }
    return $json;
}

function fatsecret_token(array &$cache): string {
    if (($cache["expires"] ?? 0) > time() + 60) {
        return $cache["token"];
    }
    $res = fatsecret_request("https://oauth.fatsecret.com/connect/token", [
        CURLOPT_POST => true,
        CURLOPT_USERPWD => FATSECRET_CLIENT_ID . ":" . FATSECRET_CLIENT_SECRET,
        CURLOPT_POSTFIELDS => http_build_query(["grant_type" => "client_credentials", "scope" => "basic"]),
    ]);
    $cache["token"] = $res["access_token"];
    $cache["expires"] = time() + (int)$res["expires_in"];
    return $cache["token"];
}

function fatsecret_get(array &$cache, string $path, array $params): array {
    $url = "https://platform.fatsecret.com/rest/$path?" . http_build_query($params + ["format" => "json"]);
    return fatsecret_request($url, [CURLOPT_HTTPHEADER => ["Authorization: Bearer " . fatsecret_token($cache)]]);
}

// FatSecret JSON gives a lone object instead of a one-element array, and nothing for zero.
function fatsecret_list($value): array {
    if ($value === null || $value === "") return [];
    return is_array($value) && array_is_list($value) ? $value : [$value];
}

// A recipes.search result in the app's Meal shape (category is added per plan).
function fatsecret_meal_from_search(array $r): array {
    return [
        "id" => (int)$r["recipe_id"],
        "name" => $r["recipe_name"],
        "totalCalories" => (int)round((float)($r["recipe_nutrition"]["calories"] ?? 0)),
        "image" => $r["recipe_image"] ?? null,
        // The search only gives ingredient names, no quantities.
        "ingredients" => array_map(
            fn($name) => ["name" => $name, "quantity" => "", "calories" => 0],
            fatsecret_list($r["recipe_ingredients"]["ingredient"] ?? null)
        ),
    ];
}

// A recipe.get result in the app's Meal shape.
function fatsecret_meal_from_get(array $r): array {
    $serving = fatsecret_list($r["serving_sizes"]["serving"] ?? null)[0] ?? [];
    return [
        "id" => (int)$r["recipe_id"],
        "name" => $r["recipe_name"],
        "totalCalories" => (int)round((float)($serving["calories"] ?? 0)),
        "image" => fatsecret_list($r["recipe_images"]["recipe_image"] ?? null)[0] ?? null,
        "ingredients" => array_map(
            fn($i) => ["name" => $i["food_name"], "quantity" => to_metric($i["ingredient_description"] ?? ""), "calories" => 0],
            fatsecret_list($r["ingredients"]["ingredient"] ?? null)
        ),
    ];
}

// Meals (without category) for recipe ids, from the 24-hour cache or recipe.get.
// Unknown or removed recipes are left out.
function fatsecret_meals_by_id(array &$cache, array $ids): array {
    $now = time();
    $meals = [];
    foreach ($ids as $id) {
        $cached = $cache["recipes"][$id] ?? null;
        if ($cached && $cached["at"] > $now - FATSECRET_CACHE_TTL) {
            $meals[] = $cached["meal"];
            continue;
        }
        fatsecret_token($cache); // a token or IP problem fails the whole request, not just one recipe
        try {
            $meal = fatsecret_meal_from_get(fatsecret_get($cache, "recipe/v2", ["recipe_id" => $id])["recipe"]);
        } catch (RuntimeException $e) {
            error_log((string)$e);
            continue;
        }
        $cache["recipes"][$id] = ["meal" => $meal, "at" => $now];
        $meals[] = $meal;
    }
    return $meals;
}

// A recipe.get result with what the recipe page shows: steps, times and servings.
function fatsecret_recipe_detail(array $r): array {
    $number = fn($v) => isset($v) && $v !== "" ? (float)$v : null;
    return fatsecret_meal_from_get($r) + [
        "directions" => array_map(
            fn($d) => to_metric($d["direction_description"]),
            fatsecret_list($r["directions"]["direction"] ?? null)
        ),
        "prepMinutes" => $number($r["preparation_time_min"] ?? null),
        "cookMinutes" => $number($r["cooking_time_min"] ?? null),
        "servings" => $number($r["number_of_servings"] ?? null),
    ];
}
