<?php
// Sends a plain-text email through the SMTP account in mail_keys.php (port 465: TLS from the start; port 587: STARTTLS; then AUTH LOGIN).
// Returns false on any failure; the reason goes to the PHP error log.
require_once __DIR__ . "/mail_keys.php";

function send_mail(string $to, string $subject, string $body): bool {
    $startTls = SMTP_PORT === 587;
    $scheme = $startTls ? "tcp" : "ssl";
    $smtp = @stream_socket_client("$scheme://" . SMTP_HOST . ":" . SMTP_PORT, $errno, $errstr, 10);
    if (!$smtp) {
        error_log("send_mail: cannot connect to " . SMTP_HOST . ": $errstr");
        return false;
    }
    stream_set_timeout($smtp, 10);

    // Sends one command (null = only read the greeting) and checks the reply code.
    $step = function (?string $command, int $expected) use ($smtp): bool {
        if ($command !== null) fwrite($smtp, $command . "\r\n");
        // Multi-line replies are "250-..." until the last line "250 ...".
        do {
            $line = fgets($smtp, 1024);
        } while ($line !== false && ($line[3] ?? " ") === "-");
        if ($line === false || (int)substr($line, 0, 3) !== $expected) {
            error_log("send_mail: expected $expected, got " . trim((string)$line));
            return false;
        }
        return true;
    };

    // Lines starting with "." are doubled so they do not end the DATA block (RFC 5321 4.5.2).
    $body = preg_replace('/^\./m', '..', str_replace(["\r\n", "\n"], "\r\n", $body));
    $message = "From: VitalSync <" . SMTP_USER . ">\r\n"
        . "To: <$to>\r\n"
        . "Subject: $subject\r\n" // ASCII only: no MIME encoding
        . "Date: " . date(DATE_RFC2822) . "\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n"
        . "\r\n$body\r\n.";

    $ok = $step(null, 220)
        && $step("EHLO vitalsync", 250)
        // Port 587 starts in clear text: switch to TLS before the password is sent, then greet again.
        && (!$startTls || ($step("STARTTLS", 220)
            && stream_socket_enable_crypto($smtp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)
            && $step("EHLO vitalsync", 250)))
        && $step("AUTH LOGIN", 334)
        && $step(base64_encode(SMTP_USER), 334)
        && $step(base64_encode(SMTP_PASSWORD), 235)
        && $step("MAIL FROM:<" . SMTP_USER . ">", 250)
        && $step("RCPT TO:<$to>", 250)
        && $step("DATA", 354)
        && $step($message, 250);
    fwrite($smtp, "QUIT\r\n");
    fclose($smtp);
    return $ok;
}
