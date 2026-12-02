<?php
// The header language menu: every offered site language, named in its own language, as a plain link to this page and
// query string in that language. A <details> disclosure, so it opens without JavaScript; language-menu.js (linked by
// the page with language-menu.css) remembers the choice as the film language and closes the menu on Escape.
// Needs $siteLanguage, $sitePath and $siteText (set by public/index.php and src/web.php).
$menuLanguages = (require __DIR__.'/../../config/brand-video.php')['languages'];
$menuPath = $sitePath === '/index.php' ? '/' : $sitePath;
$menuEscape = fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
?>
<nav class="language-menu" aria-label="<?= $siteText->html('language_menu.label') ?>">
    <details>
        <summary><svg class="language-menu-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/></svg><span lang="<?= $menuEscape($siteLanguage) ?>" dir="auto"><?= $menuEscape($menuLanguages[$siteLanguage]['label']) ?></span></summary>
        <ul>
<?php foreach (SiteLanguage::offered() as $code): ?>
            <li><a href="<?= $menuEscape(SiteLanguage::url($code, $menuPath, $_SERVER['QUERY_STRING'] ?? '')) ?>" lang="<?= $menuEscape($code) ?>" hreflang="<?= $menuEscape($code) ?>" dir="auto" data-site-language="<?= $menuEscape($code) ?>"<?= $code === $siteLanguage ? ' aria-current="page"' : '' ?>><?= $menuEscape($menuLanguages[$code]['label']) ?></a></li>
<?php endforeach; ?>
        </ul>
    </details>
</nav>
