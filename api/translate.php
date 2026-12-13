<?php
// Machine translation of FatSecret recipe text with MyMemory (free, no account, no card).
// Anonymous use allows 5,000 characters a day per server IP; past that, or on any error,
// the text stays in English. Translations are FatSecret data, so like the recipes they are
// cached 24 hours at most (pruned by fatsecret_cache_save).
const TRANSLATE_LANGS = ["fr", "es", "de"];
const MYMEMORY_MAX_BYTES = 500; // MyMemory's limit per request
const MYMEMORY_PARALLEL = 10;

// Returns $texts (same keys) translated from English to $lang; untranslatable ones unchanged.
function translate_texts(array &$cache, array $texts, string $lang): array {
    if (!in_array($lang, TRANSLATE_LANGS, true)) return $texts;

    // MyMemory takes one sentence or paragraph per request, at most 500 bytes.
    $pieces = [];
    foreach ($texts as $key => $text) {
        $pieces[$key] = strlen($text) <= MYMEMORY_MAX_BYTES
            ? [$text]
            : preg_split('/(?<=[.!?])\s+/', $text, -1, PREG_SPLIT_NO_EMPTY);
    }

    $now = time();
    $known = $cache["translations"][$lang] ?? [];
    $missing = [];
    foreach (array_merge(...array_values($pieces ?: [[]])) as $piece) {
        if (trim($piece) !== "" && !isset($known[$piece]) && strlen($piece) <= MYMEMORY_MAX_BYTES) {
            $missing[$piece] = true;
        }
    }
    if ($missing && ($cache["mymemory_blocked_until"] ?? 0) < $now) {
        foreach (array_chunk(array_keys($missing), MYMEMORY_PARALLEL) as $batch) {
            $quotaUsed = false;
            foreach (mymemory_fetch($batch, $lang, $quotaUsed) as $piece => $text) {
                $known[$piece] = ["text" => $text, "at" => $now];
            }
            if ($quotaUsed) {
                // Daily quota used up: stop asking until tomorrow.
                $cache["mymemory_blocked_until"] = strtotime("tomorrow");
                break;
            }
        }
        $cache["translations"][$lang] = $known;
    }

    $result = [];
    foreach ($pieces as $key => $parts) {
        $result[$key] = implode(" ", array_map(fn($p) => $known[$p]["text"] ?? $p, $parts));
    }
    return $result;
}

// Translates the "name" of each meal.
function translate_meal_names(array &$cache, array $meals, string $lang): array {
    $names = translate_texts($cache, array_column($meals, "name"), $lang);
    foreach (array_keys($meals) as $i => $key) $meals[$key]["name"] = $names[$i];
    return $meals;
}

// Translates one batch of pieces in parallel: [piece => translation] for those that worked.
// Sets $quotaUsed when MyMemory says the daily quota is used up.
function mymemory_fetch(array $pieces, string $lang, bool &$quotaUsed): array {
    $multi = curl_multi_init();
    $handles = [];
    foreach ($pieces as $piece) {
        $ch = curl_init("https://api.mymemory.translated.net/get?" . http_build_query(["q" => $piece, "langpair" => "en|$lang"]));
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10]);
        curl_multi_add_handle($multi, $ch);
        $handles[$piece] = $ch;
    }
    do {
        $status = curl_multi_exec($multi, $running);
        if ($running) curl_multi_select($multi);
    } while ($running && $status === CURLM_OK);

    $result = [];
    foreach ($handles as $piece => $ch) {
        $json = json_decode((string)curl_multi_getcontent($ch), true);
        curl_multi_remove_handle($multi, $ch);
        $text = $json["responseData"]["translatedText"] ?? null;
        if (!empty($json["quotaFinished"]) || ($json["responseStatus"] ?? null) == 429
            || (is_string($text) && str_starts_with($text, "MYMEMORY WARNING"))) {
            $quotaUsed = true;
        } elseif (($json["responseStatus"] ?? null) == 200 && is_string($text) && $text !== "") {
            $text = html_entity_decode($text, ENT_QUOTES | ENT_HTML5, "UTF-8");
            // MyMemory sometimes leaves markup like <x id="1"/>, and turns "180°C" into "180°".
            $text = trim(preg_replace(['/\s*<[^>]*>\s*/', '/ {2,}/'], [' ', ' '], $text));
            if (str_contains($piece, "°C")) $text = preg_replace('/(\d)\s*°(?!\s*C)/u', '$1°C', $text);
            $result[$piece] = $text;
        } else {
            error_log("MyMemory: no translation for " . substr($piece, 0, 80) . ": " . substr(json_encode($json), 0, 200));
        }
    }
    curl_multi_close($multi);
    return $result;
}
