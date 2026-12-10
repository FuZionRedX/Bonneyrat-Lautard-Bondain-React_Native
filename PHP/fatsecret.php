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

// Reads the cache from an open, locked file handle.
function fatsecret_cache_read($fp): array {
    $cache = json_decode((string)stream_get_contents($fp, -1, 0), true);
    return is_array($cache) ? $cache : [];
}

function fatsecret_cache_load(): array {
    $fp = @fopen(FATSECRET_CACHE, "r");
    if (!$fp) return [];
    flock($fp, LOCK_SH); // never read a half-written file
    $cache = fatsecret_cache_read($fp);
    fclose($fp);
    return $cache;
}

// Requests run at the same time (the app sends two at login), so the file is read again
// under the lock and what other requests added meanwhile is kept, not overwritten.
function fatsecret_cache_save(array $cache): void {
    $fp = fopen(FATSECRET_CACHE, "c+");
    flock($fp, LOCK_EX);
    $disk = fatsecret_cache_read($fp);
    $cache["recipes"] = ($cache["recipes"] ?? []) + ($disk["recipes"] ?? []);
    foreach ($disk["translations"] ?? [] as $lang => $texts) {
        $cache["translations"][$lang] = ($cache["translations"][$lang] ?? []) + $texts;
    }
    $cache["mymemory_blocked_until"] = max($cache["mymemory_blocked_until"] ?? 0, $disk["mymemory_blocked_until"] ?? 0);

    $now = time();
    $fresh = fn($entry) => $entry["at"] > $now - FATSECRET_CACHE_TTL;
    $cache["recipes"] = array_filter($cache["recipes"], $fresh);
    foreach ($cache["translations"] ?? [] as $lang => $texts) {
        $cache["translations"][$lang] = array_filter($texts, $fresh);
    }
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($cache));
    fclose($fp);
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
    // By reference: it must also see the recipes fetched below.
    $isFresh = function ($id) use (&$cache, $now) {
        return ($cache["recipes"][$id]["at"] ?? 0) > $now - FATSECRET_CACHE_TTL;
    };
    $missing = array_values(array_unique(array_filter($ids, fn($id) => !$isFresh($id))));
    if ($missing) {
        // a token or IP problem fails the whole request, not just one recipe
        $auth = ["Authorization: Bearer " . fatsecret_token($cache)];
        // One HTTPS round trip per recipe, so they run 10 at a time instead of one after another.
        foreach (array_chunk($missing, 10) as $batch) {
            $multi = curl_multi_init();
            $handles = [];
            foreach ($batch as $id) {
                $ch = curl_init("https://platform.fatsecret.com/rest/recipe/v2?" . http_build_query(["recipe_id" => $id, "format" => "json"]));
                curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_HTTPHEADER => $auth]);
                curl_multi_add_handle($multi, $ch);
                $handles[$id] = $ch;
            }
            do {
                $status = curl_multi_exec($multi, $running);
                if ($running) curl_multi_select($multi);
            } while ($running && $status === CURLM_OK);

            foreach ($handles as $id => $ch) {
                $body = (string)curl_multi_getcontent($ch);
                $json = json_decode($body, true);
                if (curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200 && isset($json["recipe"])) {
                    $cache["recipes"][$id] = ["meal" => fatsecret_meal_from_get($json["recipe"]), "at" => $now];
                } else {
                    error_log("FatSecret recipe $id: " . substr($body, 0, 300));
                }
                curl_multi_remove_handle($multi, $ch);
            }
            curl_multi_close($multi);
        }
    }
    return array_values(array_map(
        fn($id) => $cache["recipes"][$id]["meal"],
        array_filter($ids, $isFresh)
    ));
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
