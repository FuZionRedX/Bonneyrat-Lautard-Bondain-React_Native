<?php
// Login and session restore.
//   POST {"email", "password"}          -> profile + "token" (a new session)
//   POST {} with Authorization: Bearer   -> profile of that session (the app at launch), 401 if expired
require "auth.php";

$data = json_decode(file_get_contents("php://input"), true);

$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";
$token = null;

if ($email === "" && $password === "") {
    $email = require_user($conn);
} elseif ($email === "" || $password === "") {
    echo json_encode(["error" => "missing_fields"]);
    exit;
}

$stmt = $conn->prepare("
    SELECT email, password, full_name, age, gender, height, weight, goal, dark_mode, language, consent_at
    FROM users
    WHERE email = ?
    LIMIT 1
");
$stmt->bind_param("s", $email);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();

if (!$row) {
    echo json_encode(["error" => "not_found"]);
    exit;
}

if ($password !== "") {
    if (!password_verify($password, $row["password"] ?? "")) {
        echo json_encode(["error" => "wrong_password"]);
        exit;
    }
    $token = create_session($conn, $row["email"]);
}

echo json_encode([
    "email" => $row["email"],
    // ?? "": accounts made by Google/GitHub sign-in have NULL here, and the app expects strings.
    "fullName" => $row["full_name"] ?? "",
    "age" => (string)$row["age"],
    "gender" => $row["gender"] ?? "",
    "height" => (string)$row["height"],
    "weight" => (string)$row["weight"],
    "goal" => $row["goal"] ?? "",
    "darkMode" => ((int)($row["dark_mode"] ?? 0)) === 1,
    "language" => $row["language"],
    // null for accounts created before the consent checkbox: the app asks for it (ConsentGate).
    "consentAt" => $row["consent_at"],
    "token" => $token,
]);
