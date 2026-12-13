<?php
// Sign-in with Google.
//   POST {"idToken": the ID token Google gave the app} -> {"success": true, "token": session token}
// The app then loads the profile with that token (get_profile.php), as at launch.
// The email comes only from the token Google signed, never from the request.
require "auth.php";

// OAuth client IDs from Google Cloud Console (one per platform). Same values as EXPO_PUBLIC_GOOGLE_* in .env.
// They are public, not secrets: a token is accepted only if it was issued for one of them.
const GOOGLE_CLIENT_IDS = [
    // Web client ID: the app's native sign-in asks for ID tokens issued to it.
    "134597178275-s9aogr8cafp04obc74ucdhrmqm3sh0ka.apps.googleusercontent.com",
    "134597178275-i0h8njkpkpkl93sq9viee3abk8g0l6mr.apps.googleusercontent.com", // Android client ID
    "", // iOS client ID
];

$data = json_decode(file_get_contents("php://input"), true);
$idToken = $data["idToken"] ?? "";
if ($idToken === "") {
    echo json_encode(["success" => false, "error" => "missing_fields"]);
    exit;
}

// Google checks the signature and expiry; we check it was issued for this app with a verified email.
// shortcut: one HTTPS call to Google per sign-in; verify the JWT locally with Google's keys if sign-ins become frequent.
$ctx = stream_context_create(["http" => ["ignore_errors" => true, "timeout" => 10]]);
$body = @file_get_contents("https://oauth2.googleapis.com/tokeninfo?id_token=" . urlencode($idToken), false, $ctx);
if ($body === false) throw new RuntimeException("Google tokeninfo unreachable"); // answered as 500 by config.php
$info = json_decode($body, true);

$valid = is_array($info)
    && in_array($info["aud"] ?? "", array_filter(GOOGLE_CLIENT_IDS), true)
    && in_array($info["iss"] ?? "", ["accounts.google.com", "https://accounts.google.com"], true)
    && filter_var($info["email_verified"] ?? false, FILTER_VALIDATE_BOOLEAN)
    && filter_var($info["email"] ?? "", FILTER_VALIDATE_EMAIL);
if (!$valid) {
    http_response_code(401);
    die(json_encode(["success" => false, "error" => "invalid_google_token"]));
}
echo json_encode(["success" => true, "token" => provider_login($conn, $info["email"], trim($info["name"] ?? ""))]);
