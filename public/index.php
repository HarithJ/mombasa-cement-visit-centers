<?php
declare(strict_types=1);
require_once __DIR__.'/../src/SiteLanguage.php';
require_once __DIR__.'/../src/escape.php';
require_once __DIR__.'/../src/Analytics.php';
// The address decides the site language: /fr/... is French, unprefixed is English (src/SiteLanguage.php).
// $sitePath is the address without its language prefix; the pages below route on it.
$siteRoute = SiteLanguage::route($_SERVER['REQUEST_URI']);
if (isset($siteRoute['redirect'])) { header('Location: '.$siteRoute['redirect'], true, 301); exit; }
['language' => $siteLanguage, 'path' => $sitePath] = $siteRoute;
// Staff pages (admin, sign-in, decisions) are English only and never take a prefix: /fr/admin is not a page.
if ($siteLanguage === 'en' && preg_match('#^/admin(?:/|$)#', $sitePath)) { require __DIR__.'/../src/admin-web.php'; exit; }
$uiVersion = 'v3';
if ($sitePath === '/feedback') { require __DIR__.'/../src/feedback-web.php'; exit; }
if ($siteLanguage === 'en' && $sitePath === '/decide') { require __DIR__.'/../src/decide-web.php'; exit; }
if ($sitePath === '/privacy') { require __DIR__.'/../src/privacy-web.php'; exit; }
require __DIR__.'/../src/web.php';
// Asset and photo URLs are absolute, so they still resolve on a prefixed page such as /fr/.
// Stylesheets and scripts carry a hash of their contents, so browsers fetch a fresh copy after each deploy
// instead of reusing a cached old one (the server sends no Cache-Control for static files).
function asset(string $file): string { return '/assets/'.$file.'?v='.substr(md5_file(__DIR__.'/assets/'.$file) ?: '', 0, 8); }
// Catalogue text in the site language, already escaped for the page (web.php sets $siteText).
function t(string $key, array $values = []): string { global $siteText; return $siteText->html($key, $values); }
// A visitor page's address in the site language: siteLink('/privacy') is /fr/privacy on a French page. Not escaped.
function siteLink(string $path, string $query = ''): string { global $siteLanguage; return SiteLanguage::url($siteLanguage, $path, $query); }
function photoVariants(string $path): array {
    $variants = [];
    foreach ([360, 720, 1024] as $width) {
        $variant = dirname($path).'/responsive/'.pathinfo($path, PATHINFO_FILENAME).'-'.$width.'.webp';
        if (is_file(__DIR__.$variant)) $variants[$width] = $variant;
    }
    return $variants;
}
function photoSrcset(array $variants): string {
    $sources = [];
    foreach ($variants as $width => $path) $sources[] = $path.' '.$width.'w';
    return implode(', ', $sources);
}
function icon(string $name, string $class = ''): string {
    $paths = [
        'arrow' => '<path d="M4 12h15M13 5l7 7-7 7"/>',
        'diagonal' => '<path d="M6 18 18 6M6 6h12v12"/>',
        'close' => '<path d="m6 6 12 12M6 18 18 6"/>',
        'check' => '<path d="m5 12 4 4L19 6"/>',
        'leaf' => '<path d="M19 4c-8-1-14 3-14 9a6 6 0 0 0 6 6c6 0 9-7 8-15ZM5 20 15 10"/>',
        'sun' => '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
        'people' => '<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M21 20v-3a6 6 0 0 0-4-5"/>',
        'photo' => '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><path d="m3 16 5-5 5 5 3-3 5 5"/>',
        'moon' => '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
        'clock' => '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        'sound-on' => '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
        'sound-off' => '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    ];
    return '<svg class="icon icon-'.$name.' '.e($class).'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$paths[$name].'</svg>';
}
$mapLinks = require __DIR__.'/../config/locations.php';
$routeIllustrations = require __DIR__.'/../config/route-illustrations.php';
$photoDescriptions = require __DIR__.'/../config/photo-descriptions.php';
// The brand film plays on every page load before the page can be used; BRAND_INTRO_ENABLED=0 turns it off (tests do).
// It is for arriving visitors: a page that opens the booking dialog (the confirmation after a booking, a form returned
// with errors, or a /?book= link) skips it, or the film would lock the page behind the dialog.
$brandIntro = getenv('BRAND_INTRO_ENABLED') !== '0' && !$openForm && !$confirmation && !isset($_GET['confirmation']);
// The film is dubbed into several languages and served from Google Cloud Storage (see config/brand-video.php).
$brandVideo = require __DIR__.'/../config/brand-video.php';
$brandVideoBase = rtrim(getenv('BRAND_VIDEO_BASE_URL') ?: 'https://storage.googleapis.com/'.$brandVideo['bucket'].'/'.$brandVideo['folder'], '/');
// A dub whose language has a site version links to this page in that language: the film moves there when it ends.
$filmPages = [];
foreach (SiteLanguage::offered() as $code) $filmPages[$code] = SiteLanguage::url($code, $sitePath, $_SERVER['QUERY_STRING'] ?? '');
// Link previews (WhatsApp, social apps) need absolute URLs, so they use the canonical site URL when it is configured.
require_once __DIR__.'/../src/SiteUrl.php';
try { $siteUrl = SiteUrl::canonical(); } catch (RuntimeException) { $siteUrl = null; }
$destinations = [
    'galana' => ['name' => 'Galana Farm', 'description' => $siteText->text('destination.galana.description')],
];
foreach ($destinations as $id => &$destination) {
    $files = glob(__DIR__.'/assets/photos/'.$id.'/*.{webp,jpg,jpeg,png}', GLOB_BRACE) ?: [];
    sort($files);
    // A destination can list the photographs to show; listing one shows it still, without a gallery.
    if (isset($destination['photos'])) $files = array_values(array_filter($files, fn($path) => in_array(basename($path), $destination['photos'], true)));
    $destination['still'] = count($files) === 1;
    $destination['images'] = array_map(fn($path) => '/assets/photos/'.$id.'/'.basename($path), $files);
    $destination['placeholder'] = !$files;
    if (!$files) $destination['images'] = ['/assets/galana-placeholder.svg', '/assets/galana-placeholder.svg'];
    if (count($destination['images']) === 1) $destination['images'][] = $destination['images'][0];
    $destination['variants'] = array_map('photoVariants', $destination['images']);
}
unset($destination);
foreach ($destinations as $id => &$destination) {
    $destination['imageAlts'] = array_map(fn($path) => $siteText->pick($photoDescriptions[$id][basename($path)] ?? $destination['name']), $destination['images']);
}
unset($destination);
// The scripts' text (public/assets/text.js reads it): catalogue entries by prefix, and every time slot already written
// in the site language's format.
$slots = array_values(array_unique(array_merge(...array_column($schedule, 'slots'))));
$scriptText = ['language' => $siteLanguage, 'text' => $siteText->script(['film.', 'photos.', 'gallery.', 'booking.', 'confirmation.', 'date.']), 'times' => array_combine($slots, array_map([$siteText, 'time'], $slots))];
$formLocation = isset($destinations[$confirmation['destination'] ?? $input['location'] ?? '']) ? ($confirmation['destination'] ?? $input['location']) : 'galana';
?>
<!doctype html>
<html lang="<?= e($siteLanguage) ?>" dir="<?= SiteLanguage::direction($siteLanguage) ?>">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="<?= t('meta.description') ?>">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Visit Galana">
    <meta property="og:title" content="<?= t('meta.share_title') ?>">
    <meta property="og:description" content="<?= t('meta.description') ?>">
<?php if ($siteUrl): ?>
    <meta property="og:url" content="<?= e($siteUrl.SiteLanguage::url($siteLanguage)) ?>">
    <meta property="og:image" content="<?= e($siteUrl) ?>/assets/share-card.jpg">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="<?= t('meta.share_image_alt') ?>">
<?php endif; ?>
    <meta name="twitter:card" content="summary_large_image">
    <meta name="robots" content="noindex, nofollow">
    <meta name="theme-color" content="#173f35">
    <title><?= t('meta.title') ?></title>
<?php // Every language version of the homepage, English as the default; absolute when the site URL is configured. ?>
    <link rel="canonical" href="<?= e(($siteUrl ?? '').SiteLanguage::url($siteLanguage)) ?>">
<?php foreach (SiteLanguage::offered() as $code): ?>
    <link rel="alternate" hreflang="<?= e($code) ?>" href="<?= e(($siteUrl ?? '').SiteLanguage::url($code)) ?>">
<?php endforeach; ?>
    <link rel="alternate" hreflang="x-default" href="<?= e(($siteUrl ?? '').SiteLanguage::url('en')) ?>">
    <link rel="icon" href="/assets/nyumba-group.svg" type="image/svg+xml">
    <link rel="stylesheet" href="<?= asset('style.css') ?>">
    <link rel="stylesheet" href="<?= asset('travel.css') ?>">
    <link rel="stylesheet" href="<?= asset('language-menu.css') ?>">
<?php // Before the film's script, so its events are recorded (src/Analytics.php). ?>
    <?= Analytics::script(asset('analytics.js')) ?>
<?php if ($brandIntro): ?>
    <link rel="stylesheet" href="<?= asset('brand-intro.css') ?>">
    <script src="<?= asset('brand-intro.js') ?>"></script>
<?php endif; ?>
    <noscript><style>.destination-photo > .photo-secondary { display: none; }</style></noscript>
    <script id="booking-state" type="application/json"><?= json_encode($webState, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) ?></script>
    <script id="site-text" type="application/json"><?= json_encode($scriptText, JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) ?></script>
    <script id="destination-config" type="application/json"><?= json_encode($schedule, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
    <script src="<?= asset('app.js') ?>" defer></script>
    <script src="<?= asset('language-menu.js') ?>" defer></script>
</head>
<body>
<?php if ($brandIntro): ?>
<div class="brand-intro" id="brand-intro" role="dialog" aria-modal="true" aria-label="<?= t('film.label') ?>" hidden>
    <div class="brand-intro-player">
        <div class="brand-intro-screen"><video class="brand-intro-video" poster="/assets/video/brand-video-poster.webp" playsinline preload="none"></video><div class="brand-intro-bar" aria-hidden="true"><span></span></div><button class="brand-intro-sound" type="button" aria-label="<?= t('film.mute') ?>" hidden><?= icon('sound-on', 'brand-intro-sound-on') ?><?= icon('sound-off', 'brand-intro-sound-off') ?></button>
            <div class="brand-intro-choose" role="group" aria-label="<?= t('film.choose_language') ?>">
                <div class="brand-intro-languages">
<?php foreach ($brandVideo['languages'] as $code => $language): ?>
                    <button type="button" lang="<?= e($code) ?>" dir="auto" data-language="<?= e($code) ?>"<?php if (isset($filmPages[$code])): ?> data-href="<?= e($filmPages[$code]) ?>"<?php endif; ?> data-src="<?= e($brandVideoBase.'/brand-video-'.$code.'-'.$brandVideo['version'].'.mp4') ?>"><?= e($language['label']) ?></button>
<?php endforeach; ?>
                </div>
            </div>
        </div>
    </div>
</div>
<?php endif; ?>
<a class="skip-link" href="#destinations"><?= t('page.skip_link') ?></a>
<header class="header">
    <div class="header-inner">
        <div class="brand-lockup" aria-label="Nyumba Group">
            <img class="group-logo" src="/assets/nyumba-group.svg" alt="Nyumba Group" width="56" height="76">


        </div>
<?php require __DIR__.'/../src/views/language-menu.php'; ?>
    </div>
</header>
<main>
    <section class="visit-hero" aria-labelledby="hero-title">
        <div class="explorer-hero">
            <img class="explorer-landscape" src="/assets/photos/galana/01-farm.webp" srcset="/assets/photos/galana/responsive/01-farm-720.webp 720w, /assets/photos/galana/responsive/01-farm-1024.webp 1024w, /assets/photos/galana/01-farm.webp 1600w" sizes="100vw" alt="<?= t('hero.photo_alt') ?>" width="1600" height="900" fetchpriority="high">
            <div class="explorer-shade"></div>
            <div class="explorer-intro wrap"><div class="explorer-heading"><h1 id="hero-title" lang="en" dir="ltr">Visit<br>Galana<span class="hero-spark" aria-hidden="true">✳</span></h1><ul class="explorer-pillars" aria-label="<?= t('hero.pillars_label') ?>"><li><?= t('hero.pillar.soil_health') ?></li><li><?= t('hero.pillar.wildlife') ?></li><li><?= t('hero.pillar.agriculture') ?></li><li><?= t('hero.pillar.agro_tourism') ?></li></ul></div><div class="explorer-promise"><a class="explorer-button" href="#destinations"><?= t('hero.explore') ?> <?= icon('diagonal') ?></a></div></div>
        </div>
        <div class="discovery-heading wrap"><p class="eyebrow"><?= t('discovery.eyebrow') ?></p><h2><?= t('discovery.title_html') ?></h2></div>
        <div class="destinations wrap" id="destinations" aria-label="Galana Farm">
            <?php foreach ($destinations as $id => $destination): $photoSizes = '(max-width: 1000px) calc(100vw - 40px), 62vw'; ?>
            <article class="destination destination-featured" id="place-<?= e($id) ?>" data-destination="<?= e($id) ?>">
                <div class="photo-stack">
                <div class="destination-photo <?= $destination['placeholder'] ? 'placeholder' : '' ?>"<?php if ($destination['still']): ?> data-still<?php endif; ?> data-images="<?= e(json_encode($destination['images'], JSON_THROW_ON_ERROR)) ?>" data-variants="<?= e(json_encode($destination['variants'], JSON_THROW_ON_ERROR)) ?>" data-alts="<?= e(json_encode($destination['imageAlts'] ?? [], JSON_THROW_ON_ERROR)) ?>" tabindex="0" aria-label="<?= t('photos.label', ['name' => $destination['name']]) ?>">
                    <img class="photo-primary" src="<?= e($destination['variants'][0][720] ?? $destination['images'][0]) ?>" srcset="<?= e(photoSrcset($destination['variants'][0])) ?>" sizes="<?= e($photoSizes) ?>" decoding="async" alt="<?= $destination['placeholder'] ? t('photos.placeholder_alt') : e($destination['imageAlts'][0] ?? $destination['name']) ?>" width="800" height="900" fetchpriority="high">
                    <?php if (!$destination['still']): ?>
                    <img class="photo-secondary" decoding="async" alt="<?= $destination['placeholder'] ? t('photos.placeholder_alternate_alt') : e($destination['imageAlts'][1] ?? $destination['name']) ?>" width="800" height="900">
                    <noscript>
                        <img class="photo-secondary" src="<?= e($destination['variants'][1][720] ?? $destination['images'][1]) ?>" srcset="<?= e(photoSrcset($destination['variants'][1])) ?>" sizes="<?= e($photoSizes) ?>" alt="<?= $destination['placeholder'] ? t('photos.placeholder_alternate_alt') : e($destination['imageAlts'][1] ?? $destination['name']) ?>" width="800" height="900">
                    </noscript>

                    <?php if ($destination['placeholder']): ?><span class="placeholder-label"><?= t('photos.placeholder_label') ?></span><?php endif; ?>
                    <?php endif; ?>
                    <div class="photo-bottom"><button class="photo-toggle" type="button" aria-label="<?= t('photos.show_alternate', ['name' => $destination['name']]) ?>" aria-pressed="false"><?= icon('photo') ?><?php if (!$destination['placeholder'] && !$destination['still']): ?><svg class="photo-progress" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength="100" /></svg><?php endif; ?></button></div>
                </div>
                </div>
                <div class="destination-info">
                    <h2><?= e($destination['name']) ?></h2>
                    <p class="destination-description"><?= e($destination['description']) ?></p>
                    <p class="destination-badge"><?= icon('moon') ?> <?= t('destination.overnight_badge') ?></p>
                    <a class="book-button" data-book="<?= e($id) ?>" href="<?= e(siteLink('/', 'book='.$id)) ?>"><?= t('destination.book') ?> <?= icon('diagonal') ?></a>
                </div>
            </article>
            <?php endforeach; ?>
        </div>
    </section>
    <section class="final-cta reveal" aria-labelledby="cta-title"><div class="wrap final-cta-inner"><div><p class="eyebrow"><?= t('cta.eyebrow') ?></p><h2 id="cta-title"><?= t('cta.title_html') ?><span aria-hidden="true">↗</span></h2></div><a class="button dark-button" href="#destinations"><?= t('hero.explore') ?> <?= icon('diagonal') ?></a></div></section>
</main>
<footer class="footer wrap">
    <div class="footer-top"><div class="footer-brand"><img src="/assets/nyumba-group.svg" alt="Nyumba Group" width="60" height="82"><div><strong>Visit Galana</strong><span><?= t('footer.tagline') ?></span></div></div><div class="footer-links"><a href="#destinations">Galana Farm</a><a href="<?= e(siteLink('/privacy')) ?>"><?= t('footer.privacy') ?></a></div></div>
    <div class="footer-bottom"><span>© <?= date('Y') ?> Nyumba Group</span><span><?= t('footer.product') ?></span></div>
</footer>
<dialog id="booking-dialog" aria-labelledby="<?= $confirmation ? 'confirmation-title' : 'booking-title' ?>" <?= $openForm || $confirmation ? 'open' : '' ?>>
    <div class="dialog-toolbar"><span class="itinerary-label"><?= t('booking.toolbar_html') ?></span><a role="button" href="<?= e(siteLink('/')) ?>" class="close-button" aria-label="<?= t('booking.close') ?>"><?= icon('close') ?></a></div>
    <div class="dialog-shell">
        <aside class="booking-aside"><img id="booking-image" src="/assets/galana-placeholder.svg" alt="" width="500" height="800"><div class="aside-overlay"><p class="eyebrow"><?= t('booking.aside_eyebrow') ?></p><h2 id="aside-destination"><?= e($destinations[$formLocation]['name']) ?></h2><p><?= t('booking.aside_text_html') ?></p><span><?= icon('leaf') ?> Visit Galana</span></div></aside>
        <div class="booking-main">
            <div id="form-view" <?= $confirmation ? 'hidden' : '' ?>>
                <p class="eyebrow dialog-eyebrow"><?= t('booking.eyebrow') ?></p><h2 id="booking-title"><?= t('booking.title') ?></h2><p class="dialog-subtitle"><?= t('booking.subtitle') ?></p>
                <div class="prototype-notice"><span class="status-dot"></span><span><?= t('booking.notice_html') ?></span></div>
                <form id="booking-form" method="post" action="<?= e(siteLink('/')) ?>" novalidate>
                    <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>"><input type="hidden" name="submissionToken" value="<?= e($token) ?>">
                    <div id="error-summary" class="error-summary" role="alert" tabindex="-1" <?= $errors ? '' : 'hidden' ?>><?= e(implode(' ', $errors)) ?></div>
                    <div class="form-grid">
                        <div class="field"><label for="full-name"><?= t('booking.full_name') ?> <span aria-hidden="true">*</span></label><input id="full-name" name="fullName" value="<?= e($input['fullName'] ?? '') ?>" type="text" autocomplete="name" maxlength="120" required placeholder="<?= t('booking.full_name_example') ?>" aria-describedby="full-name-error"><span class="field-error" id="full-name-error"><?= e($errors['fullName'] ?? '') ?></span></div>
                        <div class="field"><label for="organization"><?= t('booking.organization') ?></label><input id="organization" name="organization" value="<?= e($input['organization'] ?? '') ?>" type="text" autocomplete="organization" maxlength="120" placeholder="<?= t('booking.organization_example') ?>" aria-describedby="organization-error"><span class="field-error" id="organization-error"><?= e($errors['organization'] ?? '') ?></span></div>
                        <div class="field"><label for="phone"><?= t('booking.phone') ?> <span aria-hidden="true">*</span></label><input id="phone" name="phone" value="<?= e($input['phone'] ?? '') ?>" type="tel" autocomplete="tel" maxlength="24" required placeholder="<?= t('booking.phone_example') ?>" aria-describedby="phone-error"><span class="field-error" id="phone-error"><?= e($errors['phone'] ?? '') ?></span></div>
                        <div class="field"><label for="email"><?= t('booking.email') ?></label><input id="email" name="email" value="<?= e($input['email'] ?? '') ?>" type="email" autocomplete="email" maxlength="254" placeholder="<?= t('booking.email_example') ?>" aria-describedby="email-error"><span class="field-error" id="email-error"><?= e($errors['email'] ?? '') ?></span></div>
                        <input id="location" name="location" type="hidden" value="<?= e($formLocation) ?>">
                        <?php foreach ($destinations as $id => $destination): ?><span hidden data-location-meta="<?= e($id) ?>" data-map-url="<?= e($mapLinks[$id]) ?>" data-route-image="<?= e($routeIllustrations[$id]['image']) ?>" data-route-alt="<?= e($siteText->pick($routeIllustrations[$id]['alt'])) ?>" data-name="<?= e($destination['name']) ?>"></span><?php endforeach; ?>
                        <span class="field-error" id="location-error" hidden><?= e($errors['location'] ?? '') ?></span>

                        <div class="field"><label for="visit-date"><?= t('booking.visit_date') ?> <span aria-hidden="true">*</span></label><input id="visit-date" name="visitDate" value="<?= e($input['visitDate'] ?? '') ?>" type="date" required aria-describedby="visit-date-error"><span class="field-error" id="visit-date-error"><?= e($errors['visitDate'] ?? '') ?></span></div>
                        <div class="field"><label for="time-slot"><?= t('booking.time_slot') ?> <span aria-hidden="true">*</span></label><select id="time-slot" name="timeSlot" required aria-describedby="time-slot-error schedule-note"><option value=""><?= t('booking.select_time') ?></option><?php foreach ($schedule[$formLocation]['slots'] ?? [] as $time): ?><option value="<?= e($time) ?>" <?= ($input['timeSlot'] ?? '') === $time ? 'selected' : '' ?>><?= e($siteText->time($time)) ?></option><?php endforeach; ?></select><span class="field-error" id="time-slot-error"><?= e($errors['timeSlot'] ?? '') ?></span></div>
                        <p class="schedule-note full" id="schedule-note"><?= icon('clock') ?> <?= t('booking.schedule_note') ?></p>
                        <div class="field full attendee-field"><div><label for="attendees"><?= t('booking.attendees') ?> <span aria-hidden="true">*</span></label><p class="field-hint" id="attendee-hint"><?= t('booking.attendees_hint') ?></p></div><div><input id="attendees" name="attendees" type="number" min="1" step="1" value="<?= e($input['attendees'] ?? '1') ?>" required aria-describedby="attendee-hint attendees-error"><span class="field-error" id="attendees-error"><?= e($errors['attendees'] ?? '') ?></span></div></div>
                    </div>
                    <label class="checkbox-label"><input id="transport-requested" name="transportRequested" type="checkbox" aria-labelledby="transport-label" aria-describedby="transport-hint transport-requested-error" <?= ($input['transportRequested'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong id="transport-label"><?= t('booking.transport') ?></strong><span id="transport-hint"><?= t('booking.transport_hint') ?></span></span></label>
                    <span class="field-error" id="transport-requested-error"><?= e($errors['transportRequested'] ?? '') ?></span>
                    <div id="overnight-option" <?= ($input['location'] ?? '') === 'galana' ? '' : 'hidden' ?>><label class="checkbox-label"><input id="overnight" aria-describedby="overnight-error" name="overnight" type="checkbox" <?= ($input['overnight'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong><?= icon('moon') ?> <?= t('booking.overnight') ?></strong></span></label></div>
                    <span class="field-error" id="overnight-error"><?= e($errors['overnight'] ?? '') ?></span>
                    <p class="privacy-note"><?= t('booking.privacy_note_html', ['privacy_url' => siteLink('/privacy')]) ?></p>
                        <div class="destination-location">
                            <details id="inline-map">
                                <summary><?= t('booking.route') ?> <span aria-hidden="true">+</span></summary>
                                <?php $route = $routeIllustrations[$formLocation]; ?>
                                <div id="inline-map-frame" class="inline-map-frame"><a id="route-image-link" href="<?= e($route['image']) ?>" target="_blank" rel="noopener noreferrer" aria-label="<?= t('booking.route_open') ?>"><img id="route-image" src="<?= e($route['image']) ?>" alt="<?= e($siteText->pick($route['alt'])) ?>" width="1774" height="887" loading="lazy"></a><span class="route-image-hint"><?= t('booking.route_hint') ?></span></div>
                            </details>
                            <a id="destination-map" href="<?= e($mapLinks[$formLocation]) ?>" target="_blank" rel="noopener noreferrer"><span><strong id="map-destination-name"><?= e($destinations[$formLocation]['name']) ?></strong><span class="map-action"><?= t('booking.map_action') ?></span></span><?= icon('diagonal') ?></a>
                        </div>
                    <button class="button submit-button" type="submit"><span id="submit-label"><?= t('booking.submit') ?></span><span class="spinner" hidden></span><?= icon('arrow', 'submit-arrow') ?></button>
                    <p class="required-note"><?= t('booking.required_note') ?></p>

                </form>
            </div>
            <div id="confirmation-view" <?= $confirmation ? '' : 'hidden' ?>><div class="confirmation-icon"><?= icon('check') ?></div><p class="eyebrow"><?= t('confirmation.eyebrow') ?></p><h2 id="confirmation-title" tabindex="-1"><?= t('confirmation.title') ?></h2><p class="confirmation-subtitle"><?= t('confirmation.subtitle') ?></p><div class="confirmation-preview"><strong><?= t('confirmation.status') ?></strong></div><div class="reference-label"><?= t('confirmation.reference') ?><strong><?= e($confirmation['reference'] ?? '') ?></strong></div><dl id="confirmation-details"><?php if ($confirmation): $notProvided = $siteText->text('confirmation.not_provided'); $rows = ['name' => $confirmation['full_name'], 'organization' => ($confirmation['organization'] ?? '') !== '' ? $confirmation['organization'] : $notProvided, 'email' => $confirmation['email'] ?? $notProvided, 'destination' => $schedule[$confirmation['destination']]['name'], 'visit_date' => $siteText->date($confirmation['visit_date']), 'time' => $siteText->text('confirmation.time_zone', ['time' => $siteText->time($confirmation['booked_time'])]), 'attendees' => (string)$confirmation['attendees'], 'transport' => $siteText->text(!empty($confirmation['transport_requested']) ? 'confirmation.transport_requested' : 'confirmation.transport_not_requested'), 'phone' => '••• ••• '.substr($confirmation['phone'], -3)]; if ($confirmation['overnight']) $rows['overnight'] = $siteText->text('confirmation.requested'); foreach ($rows as $label => $value): ?><div><dt><?= t('confirmation.'.$label) ?></dt><dd><?= e($value) ?></dd></div><?php endforeach; endif; ?></dl><?php require __DIR__.'/../src/confirmation-contacts.php'; ?><button type="button" class="confirmation-close"><?= t('confirmation.back') ?></button></div>
        </div>
    </div>
</dialog>
<dialog class="photo-lightbox" id="photo-lightbox" aria-labelledby="gallery-title">
    <div class="gallery-header"><div><p class="eyebrow"><?= t('gallery.eyebrow') ?></p><h2 id="gallery-title"></h2></div><button type="button" id="gallery-close" aria-label="<?= t('gallery.close') ?>"><?= icon('close') ?></button></div>
    <div class="gallery-stage"><button type="button" id="gallery-previous" aria-label="<?= t('gallery.previous') ?>">‹</button><img id="gallery-image" alt=""><button type="button" id="gallery-next" aria-label="<?= t('gallery.next') ?>">›</button></div>
    <p id="gallery-count" aria-live="polite"></p>
    <div id="gallery-thumbnails" class="gallery-thumbnails" aria-label="<?= t('gallery.thumbnails') ?>"></div>
</dialog>
<noscript><div class="noscript-notice"><?= t('page.noscript') ?></div></noscript>
</body>
</html>
