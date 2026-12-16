<?php
// Copy this file to mail_keys.php (git ignores it). The server sends mail through this SMTP account:
// a home connection (the Raspberry Pi) cannot deliver mail itself, port 25 is blocked.
// OVH email: the SMTP server and port are in the OVH Control Panel, under the email offer.
// Gmail: smtp.gmail.com, 465, and an App Password from https://myaccount.google.com/apppasswords.
const SMTP_HOST = "";
const SMTP_PORT = 465;    // 465 (TLS from the start) or 587 (STARTTLS)
const SMTP_USER = "";     // the full address the codes are sent from
const SMTP_PASSWORD = ""; // that mailbox's password (Gmail: the App Password)
