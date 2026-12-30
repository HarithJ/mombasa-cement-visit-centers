<?php
// The private feedback form, in the page's language ($siteText; /fr/feedback is French). Needs $siteLanguage, $sitePath.
$t = fn(string $key, array $values = []): string => $siteText->html($key, $values);
$assets = $assets ?? '/assets/';
$contacts = require __DIR__.'/../../config/contacts.php';
$destination = $invitation ? ($contacts[$invitation['destination']]['name'] ?? $siteText->text('feedback.destination_fallback')) : '';
$done = !empty($invitation['submitted_at']);
$visitDate = $invitation ? $siteText->date($invitation['visit_date']) : '';
$stars = fn(int $star): string => $siteText->plural('feedback.rating.stars', $star);
// Every language version of the form, English as the default; absolute when the site URL is configured. They name
// the bare /feedback address, never this visitor's ?token=: a canonical or hreflang URL is meant to be shared and
// indexed, and a token there would hand anyone who reads it this private form. A bare /feedback is the same form
// without its key, which is what such a link should mean.
require_once __DIR__.'/../SiteUrl.php';
try { $siteUrl = SiteUrl::canonical(); } catch (RuntimeException) { $siteUrl = ''; }
$address = fn(string $language) => $siteUrl.SiteLanguage::url($language, '/feedback');
?>
<!doctype html>
<html lang="<?= e($siteLanguage) ?>" dir="<?= SiteLanguage::direction($siteLanguage) ?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title><?= $t('feedback.title') ?></title>
<?php if (!$preview): ?><link rel="canonical" href="<?= e($address($siteLanguage)) ?>">
<?php foreach (SiteLanguage::offered() as $code): ?>
<link rel="alternate" hreflang="<?= e($code) ?>" href="<?= e($address($code)) ?>">
<?php endforeach; ?>
<link rel="alternate" hreflang="x-default" href="<?= e($address('en')) ?>">
<?php endif; ?><link rel="stylesheet" href="<?= e($assets) ?>feedback.css"><?php if (!$preview): ?><link rel="stylesheet" href="<?= e($assets) ?>language-menu.css"><script defer src="<?= e($assets) ?>language-menu.js"></script><?php endif; ?><script defer src="<?= e($assets) ?>feedback.js"></script>
<?php if ($preview): ?><script id="site-text" type="application/json"><?= json_encode(['language' => $siteLanguage, 'text' => $siteText->script(['feedback.error.'])], JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) ?></script><?php endif; ?></head>
<body data-version="<?= e($uiVersion) ?>" <?= $preview ? 'data-feedback-preview' : '' ?>>
<header class="feedback-header"><img src="<?= e($assets) ?>nyumba-group.svg" alt="Nyumba Group" width="60" height="82"><span>VISIT GALANA<br><strong><?= $t('feedback.header') ?></strong></span><?php if (!$preview) require __DIR__.'/language-menu.php'; ?></header>
<main>
<?php if ($preview): ?><aside class="preview-notice"><?= $t('feedback.preview.notice') ?> <a href="../"><?= $t('feedback.preview.back') ?></a><a href="<?= $invitation['overnight'] ? './' : 'overnight.html' ?>"><?= $t($invitation['overnight'] ? 'feedback.preview.try_day' : 'feedback.preview.try_overnight') ?></a></aside><noscript><p><?= $t('feedback.preview.noscript') ?></p></noscript><?php endif; ?>
<?php if ($unavailable): ?>
<h1><?= $t('feedback.unavailable.heading') ?></h1><p><?= isset($errors['_form']) ? e($errors['_form']) : $t('feedback.unavailable.text') ?></p>
<?php elseif ($done): ?>
<p class="eyebrow"><?= $t('feedback.eyebrow') ?></p><h1><?= $t('feedback.done.heading') ?></h1><p><?= $t('feedback.done.text') ?></p><p class="visit-context"><?= e($destination) ?></p>
<?php else: ?>
<div id="feedback-form-view"><p class="eyebrow"><?= $t('feedback.eyebrow') ?></p><h1><?= $t('feedback.heading') ?></h1><p class="intro"><?= $t('feedback.intro') ?></p>
<p class="visit-context"><strong><?= e($destination) ?></strong><br><?= $invitation['overnight'] ? $t('feedback.overnight_date', ['date' => $visitDate]) : e($visitDate) ?></p>
<?php if ($errors): ?><div class="error-summary" role="alert" tabindex="-1"><strong><?= $t('feedback.review') ?></strong><ul><?php foreach ($errors as $message): ?><li><?= e($message) ?></li><?php endforeach; ?></ul></div><?php endif; ?>
<form method="post" <?= $preview ? 'data-preview-form' : '' ?> novalidate>
<?php if (!$preview): ?><input type="hidden" name="csrf" value="<?= e($csrf) ?>"><?php endif; ?>
<fieldset><legend><?= $t('feedback.attendance.legend') ?> <span class="required"><?= $t('feedback.attendance.required') ?></span></legend><div class="attendance-options">
<?php foreach (['attended'=>'feedback.attendance.attended','not_attended'=>'feedback.attendance.not_attended'] as $value=>$label): ?><label><input type="radio" name="attendance" value="<?= e($value) ?>" <?= ($input['attendance'] ?? '') === $value ? 'checked' : '' ?> required aria-describedby="attendance-error"> <?= $t($label) ?></label><?php endforeach; ?>
</div><p id="attendance-error" class="field-error"><?= e($errors['attendance'] ?? '') ?></p></fieldset>
<fieldset id="rating-field"><legend><?= $t('feedback.rating.legend') ?></legend><p class="hint"><?= $t('feedback.rating.hint') ?></p><div class="rating-options"><?php for ($star=1;$star<=5;$star++): ?><label><input type="radio" name="rating" aria-label="<?= e($stars($star)) ?>" value="<?= $star ?>" <?= ($input['rating'] ?? '') === (string)$star ? 'checked' : '' ?> aria-describedby="rating-error"><span aria-hidden="true">★</span><span><?= e($stars($star)) ?></span></label><?php endfor; ?></div><p id="rating-error" class="field-error"><?= e($errors['rating'] ?? '') ?></p></fieldset>
<?php foreach (['enjoyment','improvement','comments'] as $name): ?>
<div class="feedback-field"><label for="<?= e($name) ?>"><?= $t('feedback.field.'.$name) ?></label><p class="hint" id="<?= e($name) ?>-hint"><?= $t('feedback.field.hint') ?></p><textarea id="<?= e($name) ?>" name="<?= e($name) ?>" rows="3" maxlength="2000" aria-describedby="<?= e($name) ?>-hint <?= e($name) ?>-error" <?= isset($errors[$name]) ? 'aria-invalid="true"' : '' ?>><?= e($input[$name] ?? '') ?></textarea><p id="<?= e($name) ?>-error" class="field-error"><?= e($errors[$name] ?? '') ?></p></div>
<?php endforeach; ?>
<p class="privacy-note"><?= $preview ? $t('feedback.preview.privacy') : $t('feedback.privacy_html', ['privacy_url' => SiteLanguage::url($siteLanguage, '/privacy')]) ?></p>
<button type="submit" <?= $preview ? 'disabled' : '' ?>><?= $t($preview ? 'feedback.preview.submit' : 'feedback.submit') ?> <span aria-hidden="true">↗</span></button>
</form></div>
<?php if ($preview): ?><div id="feedback-preview-done" hidden tabindex="-1"><h1><?= $t('feedback.preview.done.heading') ?></h1><p><?= $t('feedback.preview.done.text') ?></p><a href=""><?= $t('feedback.preview.again') ?></a></div><?php endif; ?>
<?php endif; ?>
</main><footer><?= $t('feedback.footer') ?></footer></body></html>
