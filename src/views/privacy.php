<?php
$assets = $assets ?? '/assets/';
// The wording is the site language's privacy.* catalogue text (a legal text: translations await native review).
$t = fn(string $key, array $values = []) => $siteText->html($key, $values);
// Update this date whenever the notice changes; it is written the site language's way.
$updated = $siteText->date('2026-12-03');
$home = SiteLanguage::url($siteLanguage);
// Every language version of the notice, English as the default; absolute when the site URL is configured.
try { $siteUrl = SiteUrl::canonical(); } catch (RuntimeException) { $siteUrl = ''; }
$address = fn(string $language) => $siteUrl.SiteLanguage::url($language, '/privacy');
?>
<!doctype html>
<html lang="<?= e($siteLanguage) ?>" dir="<?= SiteLanguage::direction($siteLanguage) ?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title><?= $t('privacy.title') ?></title>
<link rel="canonical" href="<?= e($address($siteLanguage)) ?>">
<?php foreach (SiteLanguage::offered() as $code): ?>
<link rel="alternate" hreflang="<?= e($code) ?>" href="<?= e($address($code)) ?>">
<?php endforeach; ?>
<link rel="alternate" hreflang="x-default" href="<?= e($address('en')) ?>">
<link rel="icon" href="<?= e($assets) ?>nyumba-group.svg" type="image/svg+xml"><link rel="stylesheet" href="<?= e($assets) ?>feedback.css"><link rel="stylesheet" href="<?= e($assets) ?>language-menu.css"><script defer src="<?= e($assets) ?>language-menu.js"></script><?= Analytics::script($assets.'analytics.js') ?></head>
<body data-version="<?= e($uiVersion) ?>">
<header class="feedback-header"><a href="<?= e($home) ?>"><img src="<?= e($assets) ?>nyumba-group.svg" alt="<?= $t('privacy.logo_alt') ?>" width="60" height="82"></a><span>VISIT GALANA<br><strong><?= $t('privacy.header') ?></strong></span><?php require __DIR__.'/language-menu.php'; ?></header>
<main class="privacy">
<p class="eyebrow"><?= $t('privacy.eyebrow') ?></p>
<h1><?= $t('privacy.heading') ?></h1>
<p class="intro"><?= $t('privacy.intro') ?></p>
<p class="visit-context"><?= $t('privacy.updated', ['date' => $updated]) ?></p>

<h2><?= $t('privacy.who.heading') ?></h2>
<p><?= $t('privacy.who.text') ?></p>

<h2><?= $t('privacy.collect.heading') ?></h2>
<ul>
<li><?= $t('privacy.collect.booking_html') ?></li>
<li><?= $t('privacy.collect.visit_html') ?></li>
<li><?= $t('privacy.collect.feedback_html') ?></li>
<li><?= $t('privacy.collect.technical_html') ?></li>
<li><?= $t('privacy.collect.analytics_html') ?></li>
</ul>
<p><?= $t('privacy.collect.limits') ?></p>

<h2><?= $t('privacy.use.heading') ?></h2>
<ul>
<li><?= $t('privacy.use.booking') ?></li>
<li><?= $t('privacy.use.team') ?></li>
<li><?= $t('privacy.use.feedback') ?></li>
<li><?= $t('privacy.use.security') ?></li>
<li><?= $t('privacy.use.analytics') ?></li>
</ul>
<p><?= $t('privacy.use.basis') ?></p>

<h2><?= $t('privacy.share.heading') ?></h2>
<ul>
<li><?= $t('privacy.share.team_html') ?></li>
<li><?= $t('privacy.share.hosting_html') ?></li>
<li><?= $t('privacy.share.email_html') ?></li>
<li><?= $t('privacy.share.sms_html') ?></li>
</ul>
<p><?= $t('privacy.share.safeguards') ?></p>

<h2><?= $t('privacy.cookies.heading') ?></h2>
<p><?= $t('privacy.cookies.text') ?></p>

<h2 id="analytics"><?= $t('privacy.analytics.heading') ?></h2>
<p><?= $t('privacy.analytics.text') ?></p>

<h2><?= $t('privacy.protect.heading') ?></h2>
<p><?= $t('privacy.protect.text') ?></p>

<h2><?= $t('privacy.rights.heading') ?></h2>
<p><?= $t('privacy.rights.intro') ?></p>
<ul>
<li><?= $t('privacy.rights.informed') ?></li>
<li><?= $t('privacy.rights.access') ?></li>
<li><?= $t('privacy.rights.correct') ?></li>
<li><?= $t('privacy.rights.object') ?></li>
</ul>
<p><?= $t('privacy.rights.request') ?></p>
<p><?= $t('privacy.rights.complaint_html') ?></p>

<h2><?= $t('privacy.children.heading') ?></h2>
<p><?= $t('privacy.children.text') ?></p>

<p class="privacy-back"><a href="<?= e($home) ?>"><?= $t('privacy.back') ?></a></p>
</main><footer><?= $t('privacy.footer') ?></footer></body></html>
