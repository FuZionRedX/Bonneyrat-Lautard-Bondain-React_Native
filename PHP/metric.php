<?php
// Converts the US kitchen units of FatSecret recipes to metric:
// "1 cup milk" -> "240 ml milk", "8 oz cheese" -> "230 g cheese", "400°F" -> "200°C", "9x13 inch" -> "23x33 cm".
// Teaspoons and tablespoons stay: they are used as spoon measures in Europe too.
// Tested by PHP/tests/metric_test.php.

// "2 1/2", "1-1/2", "1½", "1/3", "1.5", "½"
const METRIC_NUMBER = '(\d+(?:\s+|-)\d+\/\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+\/\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔⅛])';

const METRIC_UNITS = [
    // [US unit pattern, factor, metric unit]; "fl oz" before "oz".
    ['fl\.?\s*oz\.?|fluid\s+ounces?', 29.57, 'ml'],
    ['cups?', 240, 'ml'],
    ['pints?', 473, 'ml'],
    ['quarts?|qts?\.?', 946, 'ml'],
    ['gallons?|gal\.?', 3785, 'ml'],
    ['ounces?|oz\.?', 28.35, 'g'],
    ['pounds?|lbs?\.?', 453.6, 'g'],
    ['inch(?:es)?|in\.', 2.54, 'cm'],
];

function metric_number(string $s): float {
    $fractions = ["½" => 1 / 2, "¼" => 1 / 4, "¾" => 3 / 4, "⅓" => 1 / 3, "⅔" => 2 / 3, "⅛" => 1 / 8];
    $total = 0.0;
    foreach ($fractions as $char => $value) {
        if (str_contains($s, $char)) {
            $total += $value;
            $s = str_replace($char, " ", $s);
        }
    }
    foreach (preg_split('/\s+/', trim(str_replace([",", "-"], [".", " "], $s)), -1, PREG_SPLIT_NO_EMPTY) as $part) {
        [$top, $bottom] = array_pad(explode("/", $part), 2, "1");
        $total += (float)$bottom > 0 ? (float)$top / (float)$bottom : 0;
    }
    return $total;
}

// Kitchen precision: 1 under 20, 5 under 100, 10 above; centimetres always to 1.
function metric_round(float $value, string $unit): int {
    $step = $unit === "cm" || $value < 20 ? 1 : ($value < 100 ? 5 : 10);
    return (int)(round($value / $step) * $step);
}

function to_metric(string $text): string {
    // Pan sizes: "9x13 inch" -> "23x33 cm".
    $text = preg_replace_callback(
        '/(\d+)\s*[x×]\s*(\d+)\s*-?\s*(?:inch(?:es)?\b|in\.)/iu',
        fn($m) => round($m[1] * 2.54) . "x" . round($m[2] * 2.54) . " cm",
        $text
    );

    // Oven temperatures, to the nearest 10 °C. A bare "350 degrees" is Fahrenheit in a US recipe,
    // but "90 degrees" (a turn) is not a temperature, so bare degrees convert from 200 up only.
    $text = preg_replace_callback(
        '/(\d+)(?:\s*(?:-|–|to)\s*(\d+))?\s*(°\s*F\b|º\s*F\b|degrees?\s+F(?:ahrenheit)?\b|degrees?\b(?!\s*C)|F\b)/iu',
        function ($m) {
            if (!preg_match('/f/i', $m[3]) && (int)$m[1] < 200) return $m[0];
            $celsius = fn($f) => (int)(round(((int)$f - 32) * 5 / 9 / 10) * 10);
            return $celsius($m[1]) . ($m[2] !== "" ? "-" . $celsius($m[2]) : "") . "°C";
        },
        $text
    );

    $num = METRIC_NUMBER;
    foreach (METRIC_UNITS as [$unit, $factor, $metric]) {
        $text = preg_replace_callback(
            "/(?<![\\w\\/.,])$num(?:\\s*(?:-|–|to)\\s*$num)?\\s*-?\\s*(?:$unit)(?![a-z])/iu",
            function ($m) use ($factor, $metric) {
                $out = metric_round(metric_number($m[1]) * $factor, $metric);
                if (($m[2] ?? "") !== "") $out .= "-" . metric_round(metric_number($m[2]) * $factor, $metric);
                return "$out $metric";
            },
            $text
        );
    }
    return $text;
}
