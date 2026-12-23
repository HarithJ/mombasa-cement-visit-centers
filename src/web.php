<?php
declare(strict_types=1);
// The front controller passes the address without its language prefix ($sitePath).
$sitePath ??= parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (!in_array($sitePath, ['/', '/index.php'], true)) {
    http_response_code(404); header('Content-Type: text/plain; charset=utf-8'); echo 'Page not found.'; exit;
}
require_once __DIR__.'/BookingStore.php';
require_once __DIR__.'/DayBooking.php';
require_once __DIR__.'/Schedule.php';
require_once __DIR__.'/EmailDispatch.php';
require_once __DIR__.'/Translator.php';
require_once __DIR__.'/SiteLanguage.php';
// Visitor text comes from the site language's catalogue (English unless the front controller set another).
$siteLanguage ??= 'en';
$siteText = new Translator($siteLanguage);
$schedule = Schedule::load();
ini_set('session.use_strict_mode', '1');
if ($sessionPath = getenv('BOOKING_SESSION_PATH')) session_save_path($sessionPath);
session_set_cookie_params(['httponly' => true, 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'samesite' => 'Lax', 'path' => '/']);
session_start();
header('Cache-Control: no-store, private');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$errors = []; $input = []; $confirmation = null; $openForm = false;
$dbPath = getenv('BOOKING_DB') ?: __DIR__.'/../var/bookings.sqlite';
// A booking queues emails; send them as soon as the confirmation page has gone out.
if ($_SERVER['REQUEST_METHOD'] === 'POST') EmailDispatch::afterResponse($dbPath);
$newToken = fn() => bin2hex(random_bytes(32));
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $openForm = true;
    [$input, $errors] = DayBooking::validate($_POST, $schedule, $siteLanguage);
    $csrf = is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : '';
    $token = is_string($_POST['submissionToken'] ?? null) ? $_POST['submissionToken'] : '';
    if (!hash_equals($_SESSION['csrf'], $csrf) || !isset($_SESSION['tokens'][$token])) {
        http_response_code(403); $errors['_form'] = $siteText->text('booking.error.expired');
        $token = $newToken(); $_SESSION['tokens'][$token] = true;
    } elseif (!$errors) {
        try {
            $store = new BookingStore($dbPath);
            $saved = $store->create($input, hash('sha256', $token), $siteLanguage);
            $_SESSION['confirmationToken'] = hash('sha256', $token);
            header('Location: '.SiteLanguage::url($siteLanguage, '/', 'confirmation=1').'#book', true, 303); exit;
        } catch (Throwable $error) {
            error_log('Nyumba booking storage failure: '.get_class($error));
            http_response_code(503); $errors['_form'] = $siteText->text('booking.error.not_saved');
        }
    } else http_response_code(422);
} else {
    $token = $newToken(); $_SESSION['tokens'][$token] = true;
    if (is_string($_GET['book'] ?? null) && isset($schedule[$_GET['book']])) {
        $input['location'] = $_GET['book']; $openForm = true;
    }
    if (isset($_GET['confirmation'], $_SESSION['confirmationToken'])) {
        try {
            $confirmation = (new BookingStore($dbPath))->findByToken($_SESSION['confirmationToken']);
            // A confirmation for a destination no longer offered is not shown again.
            if ($confirmation && !isset($schedule[$confirmation['destination']])) $confirmation = null;
        }
        catch (Throwable $error) { http_response_code(503); $errors['_form'] = $siteText->text('booking.error.confirmation_unavailable'); }
    }
}
$webState = ['input' => $input, 'errors' => $errors, 'confirmation' => $confirmation, 'openForm' => $openForm];
