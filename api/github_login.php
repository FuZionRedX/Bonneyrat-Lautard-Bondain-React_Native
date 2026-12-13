<?php
// Sign-in with GitHub.
//   POST {"code", "codeVerifier", "redirectUri": from GitHub's redirect to the app} -> {"success": true, "token": session token}
// GitHub gives the app a one-time code, not an ID token: only the server can turn it into an
// access token, because that needs the client secret. The email then comes from GitHub's API,
// never from the request.
require "auth.php";
require_once __DIR__ . "/github_keys.php";

$data = json_decode(file_get_contents("php://input"), true);
$code = $data["code"] ?? "";
$codeVerifier = $data["codeVerifier"] ?? "";
$redirectUri = $data["redirectUri"] ?? "";
if ($code === "" || $codeVerifier === "" || $redirectUri === "") {
    echo json_encode(["success" => false, "error" => "missing_fields"]);
    exit;
}

function reject(): void {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "invalid_github_code"]));
}

// Calls GitHub and returns the decoded JSON. GitHub's API refuses requests without a User-Agent.
function github(string $url, array $headers, ?array $post = null): mixed {
    $http = ["ignore_errors" => true, "timeout" => 10, "header" => array_merge(["Accept: application/json", "User-Agent: VitalSync"], $headers)];
    if ($post !== null) {
        $http["method"] = "POST";
        $http["header"][] = "Content-Type: application/x-www-form-urlencoded";
        $http["content"] = http_build_query($post);
    }
    $body = @file_get_contents($url, false, stream_context_create(["http" => $http]));
    if ($body === false) throw new RuntimeException("GitHub unreachable"); // answered as 500 by config.php
    return json_decode($body, true);
}

// The code is single-use and bound to this app's secret, redirect URI and PKCE verifier.
$tokenInfo = github("https://github.com/login/oauth/access_token", [], [
    "client_id" => GITHUB_CLIENT_ID,
    "client_secret" => GITHUB_CLIENT_SECRET,
    "code" => $code,
    "redirect_uri" => $redirectUri,
    "code_verifier" => $codeVerifier,
]);
$accessToken = $tokenInfo["access_token"] ?? "";
if ($accessToken === "") reject();
$auth = ["Authorization: Bearer $accessToken"];

// Only the primary, verified address: GitHub has checked the user owns it.
$email = "";
foreach (github("https://api.github.com/user/emails", $auth) ?: [] as $entry) {
    if (($entry["primary"] ?? false) && ($entry["verified"] ?? false)) $email = $entry["email"] ?? "";
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) reject();

$user = github("https://api.github.com/user", $auth);
$name = trim($user["name"] ?? "") ?: ($user["login"] ?? "");

echo json_encode(["success" => true, "token" => provider_login($conn, $email, $name)]);
