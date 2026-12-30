<?php
declare(strict_types=1);
// Run: php tests/education.test.php   Checks the map, the county data and the finished page agree.
$root = dirname(__DIR__); $fail = 0; ob_start(); // buffered: the page sends headers
$ok = function (bool $c, string $m) use (&$fail): void { echo ($c ? 'ok   ' : 'FAIL ').$m."\n"; if (!$c) $fail++; };
$map = json_decode(file_get_contents("$root/config/education-map.json"), true, 16, JSON_THROW_ON_ERROR);
$d = json_decode(file_get_contents("$root/public/assets/education-data.json"), true, 32, JSON_THROW_ON_ERROR);
$ids = array_column($map, 'id'); $have = array_keys($d['counties']); sort($ids); sort($have);
$ok(count($ids) === 47 && $ids === $have, '47 counties, the same on the map and in the data');
$bad = array_filter($d['counties'], fn($c) => count($c['r']) !== 12 || count($c['t']) !== 12 || !$c['markets'] || !$c['top'] || $c['soil']['phh2o'] < 4 || $c['soil']['phh2o'] > 9.5 || $c['cold']['kw'] <= 0);
$ok(!$bad, 'every county has rain, heat, soil, crops, markets and a cold-room size');
$guides = file_get_contents("$root/public/assets/education-guides.js"); $missing = [];
foreach ($d['counties'] as $c) foreach (array_merge($c['best'], $c['alt'], $c['irr'], array_keys($c['fit'])) as $k) if (!str_contains($guides, "\n  $k: [")) $missing[$k] = 1;
$ok(!$missing, 'every suggested crop has a how-to-grow guide '.implode(',', array_keys($missing)));
$_SERVER['REQUEST_URI'] = '/education-new'; $_SERVER['REQUEST_METHOD'] = 'GET';
ob_start(); require "$root/src/education-web.php"; $html = ob_get_clean();
$ok(substr_count($html, 'data-county="') === 47, 'the page draws 47 counties');
$ok(substr_count($html, 'class="lv lv-') === 3, 'three levels to choose from');
$ok(str_contains($html, 'education-new.js') && !str_contains($html, 'data-y-spent'), 'the page loads its own script, without the numbers row');
$ok(!preg_match('/ style="|<style|<script>|onclick=/', $html), 'nothing inline that the security policy would block');
exec(escapeshellarg(PHP_BINARY).' -r '.escapeshellarg("\$_SERVER['REQUEST_URI']='/education';\$_SERVER['REQUEST_METHOD']='GET';require '$root/src/education-web.php';"), $old);
$ok(implode('', $old) === '' && !file_exists("$root/src/views/education.php") && !file_exists("$root/public/assets/education.js"), 'the first version is gone and its address only forwards');
exit($fail ? 1 : 0);
