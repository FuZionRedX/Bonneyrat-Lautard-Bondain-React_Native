<?php
// Run: php PHP/tests/metric_test.php (CI runs it too).
require __DIR__ . "/../metric.php";

$cases = [
    "1/2 cup light brown sugar" => "120 ml light brown sugar",
    "2 1/2 cups bran flakes cereal" => "600 ml bran flakes cereal",
    "1/3 cup organic oat flour" => "80 ml organic oat flour",
    "1½ cups milk" => "360 ml milk",
    "1-1/2 cups flour" => "360 ml flour",
    "2-3 cups water" => "480-720 ml water",
    "4 fl oz orange juice" => "120 ml orange juice",
    "8 oz. cream cheese" => "230 g cream cheese",
    "1 lb ground beef" => "450 g ground beef",
    "Preheat oven to 400°F." => "Preheat oven to 200°C.",
    "Bake at 350 degrees F for 20 minutes" => "Bake at 180°C for 20 minutes",
    "Preheat to 350 degrees." => "Preheat to 180°C.",
    "Bake at 350-375°F" => "Bake at 180-190°C",
    "Grease a 9x13 inch pan" => "Grease a 23x33 cm pan",
    "Use a 9-inch pie dish" => "Use a 23 cm pie dish",
    // Left alone:
    "1/4 tsp salt" => "1/4 tsp salt",
    "5 tbsps canola oil" => "5 tbsps canola oil",
    "Allow muffins to rest 2-3 minutes" => "Allow muffins to rest 2-3 minutes",
    "Add the dry mixture about ⅓ at a time" => "Add the dry mixture about ⅓ at a time",
    "Turn the dough 90 degrees" => "Turn the dough 90 degrees",
    "Step 2 Fold in the eggs" => "Step 2 Fold in the eggs",
    "Bake for 20 to 25 minutes" => "Bake for 20 to 25 minutes",
];

$failed = 0;
foreach ($cases as $input => $want) {
    $got = to_metric($input);
    if ($got !== $want) {
        $failed++;
        echo "FAIL: $input\n  got:  $got\n  want: $want\n";
    }
}
echo $failed ? "$failed of " . count($cases) . " failed\n" : count($cases) . " passed\n";
exit($failed ? 1 : 0);
