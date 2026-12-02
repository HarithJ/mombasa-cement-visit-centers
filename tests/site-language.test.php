<?php
declare(strict_types=1);
// SiteLanguage::route on addresses fetch() can't send (browsers turn \ into / before sending), so checked directly.
require __DIR__.'/../src/SiteLanguage.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
// An English redirect never leaves the site: browsers read both //host and /\host as another host.
$redirects = ['/en/\\evil.com' => '/evil.com', '/en//\\evil.com' => '/evil.com', '/en/\\/\\evil.com?x=1' => '/evil.com?x=1', '/en/' => '/', '/en/\\' => '/', '/en/privacy' => '/privacy'];
foreach ($redirects as $uri => $target) {
    $route = SiteLanguage::route($uri);
    check(($route['redirect'] ?? null) === $target, "$uri should redirect to $target, got ".json_encode($route));
    check(preg_match('#^/(?:[^/\\\\]|$)#', $route['redirect']) === 1, "$uri stays on the site");
}
echo "PASS /en/ redirects trim backslashes as well as slashes, so they never point off the site\n";
// The front controller's own name is the homepage, so pages build "this page in language X" from '/', not '/index.php'.
check(SiteLanguage::route('/index.php?book=galana') === ['language' => 'en', 'path' => '/'], '/index.php is the English homepage');
check(SiteLanguage::route('/fr/index.php') === ['language' => 'fr', 'path' => '/'], '/fr/index.php is the French homepage');
check(SiteLanguage::route('/fr/privacy') === ['language' => 'fr', 'path' => '/privacy'], '/fr/privacy is the French notice');
echo "PASS /index.php routes as the homepage\n";
