<?php
declare(strict_types=1);
// Visit Galana / Education: farming in Kenya's 47 counties, at three levels. Read-only; nothing is collected or stored.
// /education-new was the page's first live address, so it still redirects here, as do /educations and a trailing slash.
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) !== '/education') { header('Location: /education', true, 301); exit; }
header('Cache-Control: public, max-age=600');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) { http_response_code(405); header('Allow: GET, HEAD'); exit; }
$counties = json_decode(file_get_contents(__DIR__.'/../config/education-map.json'), true, 16, JSON_THROW_ON_ERROR);
require __DIR__.'/views/education.php';
