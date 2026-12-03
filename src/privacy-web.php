<?php
declare(strict_types=1);
require_once __DIR__.'/escape.php';
require_once __DIR__.'/Translator.php';
require_once __DIR__.'/SiteLanguage.php';
require_once __DIR__.'/SiteUrl.php';
require_once __DIR__.'/Analytics.php';
header('Cache-Control: public, max-age=3600');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'");
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) { http_response_code(405); header('Allow: GET, HEAD'); exit; }
// The front controller sets the site language from the address (/fr/privacy is French).
$siteLanguage ??= 'en';
$sitePath ??= '/privacy';
$siteText = new Translator($siteLanguage);
require __DIR__.'/views/privacy.php';
