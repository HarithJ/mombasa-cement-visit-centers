<?php
// The header language menu: every offered site language, named in its own language, as a plain link to this page and
// query string in that language. A <details> disclosure, so it opens without JavaScript; language-menu.js (linked by
// the page with language-menu.css) remembers the choice as the film language and closes the menu on Escape.
// Needs $siteLanguage, $sitePath and $siteText (set by public/index.php and src/web.php).
require_once __DIR__.'/../escape.php';
?>
<nav class="language-menu" aria-label="<?= $siteText->html('language_menu.label') ?>">
    <details>
        <summary><svg class="language-menu-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/></svg><span lang="<?= e($siteLanguage) ?>" dir="auto"><?= e(SiteLanguage::label($siteLanguage)) ?></span></summary>
        <ul>
<?php foreach (SiteLanguage::offered() as $code): ?>
            <li><a href="<?= e(SiteLanguage::url($code, $sitePath, $_SERVER['QUERY_STRING'] ?? '')) ?>" lang="<?= e($code) ?>" hreflang="<?= e($code) ?>" dir="auto" data-site-language="<?= e($code) ?>"<?= $code === $siteLanguage ? ' aria-current="page"' : '' ?>><?= e(SiteLanguage::label($code)) ?></a></li>
<?php endforeach; ?>
        </ul>
    </details>
</nav>
