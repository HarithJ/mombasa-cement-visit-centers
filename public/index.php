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
// The Education page is English only, so it takes no prefix and is linked only from the English homepage.
if ($siteLanguage === 'en' && preg_match('#^/education(?:s|-new)?/?$#', $sitePath)) { require __DIR__.'/../src/education-web.php'; exit; }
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
$photoDescriptions = require __DIR__.'/../config/photo-descriptions.php';
$photoAlt = fn(string $file): string => $siteText->pick($photoDescriptions['galana'][$file] ?? 'Galana Farm');
// The brand film plays on every page load before the page can be used; BRAND_INTRO_ENABLED=0 turns it off (tests do).
// It is for arriving visitors: a page that opens at the booking form (the confirmation after a booking, a form returned
// with errors, or a /?book= link) skips it.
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
// The scripts' text (public/assets/text.js reads it): catalogue entries by prefix, and every time slot already written
// in the site language's format.
$slots = array_values(array_unique(array_merge(...array_column($schedule, 'slots'))));
$scriptText = ['language' => $siteLanguage, 'text' => $siteText->script(['film.', 'booking.', 'confirmation.', 'date.', 'route.']), 'times' => array_combine($slots, array_map([$siteText, 'time'], $slots))];
$formLocation = isset($schedule[$confirmation['destination'] ?? $input['location'] ?? '']) ? ($confirmation['destination'] ?? $input['location']) : 'galana';
// The first and last start times on the page come from the schedule, written in the site language's format.
$visitSlots = $schedule['galana']['slots'];
$visitTimes = ['first' => $siteText->time(min($visitSlots)), 'last' => $siteText->time(max($visitSlots))];
$visitTeam = (require __DIR__.'/../config/contacts.php')['galana']['people'];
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
    <meta name="theme-color" content="#0a0a0a">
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
    <link rel="stylesheet" href="<?= asset('sections.css') ?>">
    <link rel="stylesheet" href="<?= asset('kenya.css') ?>">
    <link rel="stylesheet" href="<?= asset('kenya-languages.css') ?>">
    <script>document.documentElement.classList.add('js');</script>
<?php // Before the film's script, so its events are recorded (src/Analytics.php). ?>
    <?= Analytics::script(asset('analytics.js')) ?>
<?php if ($brandIntro): ?>
    <link rel="stylesheet" href="<?= asset('brand-intro.css') ?>">
    <script src="<?= asset('brand-intro.js') ?>"></script>
<?php endif; ?>
    <script id="booking-state" type="application/json"><?= json_encode($webState, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) ?></script>
    <script id="site-text" type="application/json"><?= json_encode($scriptText, JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) ?></script>
    <script id="destination-config" type="application/json"><?= json_encode($schedule, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
    <script src="<?= asset('app.js') ?>" defer></script>
    <script src="<?= asset('language-menu.js') ?>" defer></script>
    <script src="<?= asset('sections.js') ?>" defer></script>
    <script src="<?= asset('header.js') ?>" defer></script>
    <script src="<?= asset('ring.js') ?>" defer></script>
    <script src="<?= asset('route.js') ?>" defer></script>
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
<a class="skip-link" href="#book"><?= t('page.skip_link') ?></a>
<header class="site-header" data-site-header>
    <div class="site-header-inner">
        <a class="khero-logo" href="#top" aria-label="<?= t('nav.home') ?>"><img class="group-logo" src="/assets/nyumba-group.svg" alt="Nyumba Group" width="46" height="80"></a>
        <nav class="site-nav" aria-label="<?= t('nav.label') ?>"><a href="#photos"><?= t('nav.photos') ?></a><a href="#day"><?= t('nav.day') ?></a><a href="#getting-there"><?= t('nav.getting_there') ?></a><a href="#questions"><?= t('nav.questions') ?></a><?php if ($siteLanguage === 'en'): ?><a class="site-nav-edu" href="/education-new">Education</a><?php endif ?><a class="site-nav-cta" href="#book"><?= t('nav.book') ?></a></nav>
<?php require __DIR__.'/../src/views/language-menu.php'; ?>
    </div>
</header>
<main>
    <section class="khero" id="top" aria-labelledby="hero-title">
        <figure class="pivot-stage">
            <img src="/assets/hero-fields.webp" srcset="/assets/hero-fields-720.webp 720w, /assets/hero-fields-1024.webp 1024w, /assets/hero-fields.webp 1600w" sizes="(min-aspect-ratio: 16/9) 100vw, 178vh" alt="<?= t('hero.photo_alt') ?>" width="1600" height="900" fetchpriority="high">
        </figure>
        <div class="khero-wash" aria-hidden="true"></div>
        <div class="khero-inner">
            <div class="khero-copy">
                <p class="khero-kicker"><span class="kflag" aria-hidden="true"></span><?= t('hero.kicker') ?></p>
                <h1 id="hero-title" lang="en" dir="ltr"><span class="khero-visit">Visit</span> <span class="khero-big"><span class="k-red">Gal</span><span class="k-green">ana</span></span></h1>
                <ul class="khero-tags" aria-label="<?= t('hero.pillars_label') ?>">
                    <li class="t-red"><span class="t-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20v-7M12 13c0-4 3-7 7-7 0 4-3 7-7 7ZM12 15c0-3-2.4-5.5-6.5-5.5 0 3 2.4 5.5 6.5 5.5ZM4 20h16"/></svg></span><?= t('hero.pillar.soil_health') ?></li>
                    <li class="t-green"><span class="t-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14.6 2.8 17.8 4.6 16 6.1v5.3l-2.6 2.4H7.2L5.6 15.4V21M13.4 13.8V21M8.6 15.6V21M14.9 2.9l-.6-1.5M16.6 3.6l.5-1.4"/><circle cx="9.6" cy="15.9" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none"/><circle cx="14.6" cy="8.6" r=".8" fill="currentColor" stroke="none"/></svg></span><?= t('hero.pillar.wildlife') ?></li>
                    <li class="t-black"><span class="t-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 7c4 2 6 5 5.5 8.5-.5 3.2-3 4.5-5.5 4.5s-5-1.3-5.5-4.5C6 12 8 9 12 7Z"/><path d="M12 7V3M12 5c-1.4-1.4-2.8-1.4-3.8-.9M12 5c1.4-1.4 2.8-1.4 3.8-.9M10.3 11c0 3 .5 5 1.7 7.5M13.7 11c0 3-.5 5-1.7 7.5"/></svg></span><?= t('hero.pillar.agriculture') ?></li>
                    <li class="t-red"><span class="t-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4.5 9h5v8.5a3 3 0 0 1-6 0V13ZM14.5 9h5l1 4v4.5a3 3 0 0 1-6 0ZM9.5 11h5M9.5 15h5M5.5 9V6h3v3M15.5 9V6h3v3"/></svg></span><?= t('hero.pillar.agro_tourism') ?></li>
                </ul>
                <div class="khero-actions"><a class="khero-button" href="#book" data-book="galana"><?= t('hero.book') ?> <?= icon('arrow') ?></a><a class="khero-link" href="#photos"><?= t('hero.explore') ?></a></div>
            </div>
        </div>
    </section>
    <?php
    // Sneak peek: every Galana photo on a slowly turning 3D ring. Drag to spin it; click a photo to open it.
    $ringPhotos = [
        ['02-circular-fields-aerial.webp', 'A pivot circle under the clouds'], ['10-irrigation-at-dusk.webp', 'Irrigation at dusk'],
        ['12-maize-fields.webp', 'Maize, row after row'], ['13-onion-flower.webp', 'Onion in flower'], ['08-harvesting-aerial.webp', 'Harvest, straight down'],
        ['16-sunset.webp', 'Sunset on the water'], ['15-tractor-in-field.webp', 'Working the soil'], ['11-irrigation-at-sunset.webp', 'Irrigation at sunset'],
        ['09-irrigated-plots.webp', 'Irrigated plots'], ['07-green-fields.webp', 'Where the green begins'], ['05-farmland-aerial.webp', 'Fields and dams from the air'],
        ['06-field-irrigation.webp', 'Watering the field'], ['01-farm.webp', 'Rows to the horizon'], ['04-farm-sprayer.webp', 'Heading out to spray'],
        ['14-tractor.webp', 'Ready for the day'], ['03-cultivated-fields.webp', 'Cultivated fields'], ['11-irrigation-pumps.webp', 'Irrigation pumps'], ['02-tractor-shed.webp', 'The tractor shed'],
    ];
    $ringPhotos = array_values(array_filter($ringPhotos, fn($p) => is_file(__DIR__.'/assets/photos/galana/'.$p[0])));
    ?>
    <section class="peek" id="photos" aria-labelledby="peek-title" data-peek>
        <?php // "SNEAK PEEK": a pair of eyes peeks up from behind the two E's, looks around (and at the pointer), blinks and ducks back down. ?>
        <h2 class="peek-heading<?= $siteLanguage === 'en' ? '' : ' peek-local' ?>" id="peek-title">
<?php if ($siteLanguage === 'en'): ?>
            <span class="ph-sneak">Sneak</span>
            <span class="ph-peek">P<span class="ph-ee">EE<span class="ph-eyes" aria-hidden="true" data-eyes><span class="ph-eye" data-eye><span class="ph-pupil"></span></span><span class="ph-eye" data-eye><span class="ph-pupil"></span></span></span></span>K</span>
<?php else: // other languages have no two E's to hide behind, so the eyes peek over the whole title ?>
            <span class="ph-peek"><span class="ph-word"><?= t('peek.title') ?><span class="ph-eyes" aria-hidden="true" data-eyes><span class="ph-eye" data-eye><span class="ph-pupil"></span></span><span class="ph-eye" data-eye><span class="ph-pupil"></span></span></span></span></span>
<?php endif; ?>
            <span class="ph-sub"><?= t('peek.subtitle') ?></span>
        </h2>
        <div class="ring-stage" data-ring-stage>
            <div class="ring" data-ring>
                <?php // Each photo once, on a wide arc that loops endlessly (assets/ring.js places them).
                foreach ($ringPhotos as $i => [$file, $caption]):
                // The captions are written in English; other languages name the photo by its own description.
                if ($siteLanguage !== 'en') $caption = str_replace(' — Galana Farm', '', $photoAlt($file));
                $path = '/assets/photos/galana/'.$file; $v = photoVariants($path); ?>
                <figure class="ring-card" style="--i:<?= $i ?>" tabindex="0" role="button" data-ring-card data-full="<?= e($v[1024] ?? $path) ?>" data-caption="<?= e($caption) ?>" aria-label="<?= t('peek.open', ['caption' => $caption]) ?>">
                    <img src="<?= e($v[720] ?? $path) ?>" alt="<?= e($photoAlt($file)) ?>" loading="lazy" decoding="async" draggable="false">
                    <figcaption><?= e($caption) ?></figcaption>
                </figure>
                <?php endforeach; ?>
            </div>
        </div>
        <div class="ring-nav"><button type="button" class="ring-btn" data-ring-step="1" aria-label="<?= t('peek.previous') ?>"><?= icon('arrow') ?></button><button type="button" class="ring-btn" data-ring-step="-1" aria-label="<?= t('peek.next') ?>"><?= icon('arrow') ?></button></div>
        <dialog class="ring-viewer" data-ring-viewer aria-label="<?= t('peek.viewer') ?>">
            <figure class="rv-frame"><img alt="" data-ring-viewer-img><figcaption><span data-ring-viewer-cap></span><span class="rv-count" data-ring-viewer-count></span></figcaption></figure>
            <button type="button" class="ring-btn rv-nav rv-prev" data-ring-viewer-step="-1" aria-label="<?= t('peek.previous') ?>"><?= icon('arrow') ?></button>
            <button type="button" class="ring-btn rv-nav rv-next" data-ring-viewer-step="1" aria-label="<?= t('peek.next') ?>"><?= icon('arrow') ?></button>
            <button type="button" class="ring-btn ring-close" data-ring-close aria-label="<?= t('peek.close') ?>"><?= icon('close') ?></button>
        </dialog>
    </section>
    <?php
    // A visit, start to finish, as five prints laid out in a row with a pencilled trail between them. Only what the
    // farm offers: start times from the schedule, lunch, sunset, and the one-night stay requested with the booking.
    // Each step: its catalogue name (day.{name}.*), what's on the print (a photo, or an animated scene), tilt in
    // degrees, and its fact chips (icon => day.fact.*).
    $day = [
        ['arrive', 'scene:gate', -3, ['clock' => 'start', 'pin' => 'gate', 'free' => 'free']],
        ['explore', '06-field-irrigation.webp', 2, ['field' => 'acres', 'onion' => 'crops', 'drop' => 'pivots']],
        ['lunch', 'scene:lunch', 1, ['fork' => 'lunch', 'leaf' => 'fresh']],
        ['sunset', '11-irrigation-at-sunset.webp', 2, ['sun' => 'golden_hour', 'camera' => 'pictures']],
        ['overnight', 'scene:night', -2.5, ['moon' => 'one_night', 'group' => 'group', 'fire' => 'bonfire']],
    ];
    // Small icons for the fact chips under each step.
    $dayIcon = fn(string $d) => '<svg viewBox="0 0 24 24">'.$d.'</svg>';
    $dayIcons = [
        'clock' => $dayIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
        'pin' => $dayIcon('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.3"/>'),
        'free' => $dayIcon('<path d="M3.5 12.5 11 5h7.5v7.5L11 20Z"/><circle cx="15" cy="8.5" r="1.2"/>'),
        'field' => $dayIcon('<ellipse cx="12" cy="13" rx="9" ry="5"/><path d="M12 13 18 10"/><circle cx="12" cy="13" r="1"/>'),
        'onion' => $dayIcon('<path d="M12 7c4 2 6 5 5.5 8.5-.5 3.2-3 4.5-5.5 4.5s-5-1.3-5.5-4.5C6 12 8 9 12 7Z"/><path d="M12 7V3M12 5c-1.4-1.4-2.8-1.4-3.8-.9M12 5c1.4-1.4 2.8-1.4 3.8-.9M10.3 11c0 3 .5 5 1.7 7.5M13.7 11c0 3-.5 5-1.7 7.5"/>'),
        'drop' => $dayIcon('<path d="M12 3.5s5.5 6 5.5 10a5.5 5.5 0 0 1-11 0c0-4 5.5-10 5.5-10Z"/>'),
        'fork' => $dayIcon('<path d="M7 3v7M5 3v5a2 2 0 0 0 4 0V3M7 10v11M17 3c-2 1.5-3 4-3 7h3v11"/>'),
        'leaf' => $dayIcon('<path d="M19 4c-8-1-14 3-14 9a6 6 0 0 0 6 6c6 0 9-7 8-15ZM5 20 15 10"/>'),
        'sun' => $dayIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>'),
        'camera' => $dayIcon('<path d="M4 8h3l2-2.5h6L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>'),
        'moon' => $dayIcon('<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>'),
        'group' => $dayIcon('<circle cx="9" cy="7.5" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4.5a3 3 0 0 1 0 6M21 20v-2a6 6 0 0 0-4-5.6"/>'),
        'fire' => $dayIcon('<path d="M12 21c-4 0-6-2.6-6-5.6 0-3.4 3-5.4 3-9.4 2.6 1.4 4 3.6 4 6 1-.6 1.6-1.8 1.6-3.2 2.4 1.8 3.4 4.2 3.4 6.6 0 3-2 5.6-6 5.6Z"/>'),
    ];
    ?>
    <section class="day" id="day" aria-labelledby="day-title" data-day>
        <div class="day-wrap">
            <div class="day-head">
                <div class="day-intro">
                    <p class="section-kicker"><span aria-hidden="true"></span><?= t('day.kicker') ?></p>
                    <h2 class="section-title" id="day-title"><?= t('day.title') ?></h2>
                    <p class="section-lead"><?= t('day.lead') ?></p>
                </div>
                <p class="day-note" data-day-note><span><?= t('day.note_free') ?></span> <span><?= t('day.note_start', $visitTimes) ?></span></p>
            </div>
            <div class="day-row">
                <svg class="day-trail" data-day-trail aria-hidden="true" focusable="false">
                    <defs><mask id="day-trail-reveal" maskUnits="userSpaceOnUse"><path class="day-trail-reveal" data-day-trail-reveal pathLength="1"/></mask></defs>
                    <path class="day-trail-dots" data-day-trail-dots mask="url(#day-trail-reveal)"/>
                </svg>
                <ol class="day-steps" data-day-steps tabindex="0" aria-label="<?= t('day.steps_label') ?>">
                    <?php foreach ($day as $n => [$step, $print, $tilt, $facts]): ?>
                    <li class="day-step" data-day-step style="--tilt:<?= $tilt ?>deg">
                        <?php $scene = str_starts_with($print, 'scene:') ? substr($print, 6) : null; ?>
                        <p class="day-label"><span class="day-num"><?= str_pad((string)($n + 1), 2, '0', STR_PAD_LEFT) ?></span> · <?= t("day.$step.label") ?><?php if ($scene === 'night'): ?> <span class="day-optional"><?= t('day.optional') ?></span><?php endif; ?></p>
                        <figure class="day-print<?= $scene ? ' day-print-scene day-print-'.$scene : '' ?>" data-day-print>
                            <?php if ($scene): require __DIR__.'/../src/views/'.$scene.'-scene.php'; ?>
                            <?php else: $path = '/assets/photos/galana/'.$print; $v = photoVariants($path); ?>
                            <img src="<?= e($v[720] ?? $path) ?>" srcset="<?= e(photoSrcset($v)) ?>" sizes="(max-width: 900px) 72vw, 260px" alt="<?= e($photoAlt($print)) ?>" width="1600" height="1064" loading="lazy" decoding="async">
                            <?php endif; ?>
                        </figure>
                        <h3><?= t("day.$step.title") ?></h3>
                        <p class="day-text"><?= t("day.$step.text") ?></p>
                        <ul class="day-facts"><?php foreach ($facts as $ic => $fact): ?><li><span class="df-ic df-<?= e($ic) ?>" aria-hidden="true"><?= $dayIcons[$ic] ?></span><?= t("day.fact.$fact", $visitTimes) ?></li><?php endforeach; ?></ul>
                    </li>
                    <?php endforeach; ?>
                </ol>
            </div>
            <p class="day-swipe" aria-hidden="true"><?= t('day.swipe') ?></p>
        </div>
    </section>
    <section class="getting-there" id="getting-there" aria-labelledby="getting-there-title" data-map>
        <div class="getting-there-inner">
            <div class="getting-there-copy">
                <p class="section-kicker"><span aria-hidden="true"></span><?= t('nav.getting_there') ?></p>
                <h2 class="section-title" id="getting-there-title"><?= t('there.title') ?></h2>
                <p class="section-lead"><?= t('there.lead') ?></p>
                <div class="kroute" data-kroute>
                    <div class="kroute-tabs" role="tablist" aria-label="<?= t('there.tabs_label') ?>">
                        <button type="button" role="tab" id="kroute-tab-fly" aria-controls="kroute-fly" aria-selected="true" data-mode="fly"><svg class="kr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13.5 21 7.5c1-.3 1.6.9.7 1.4L5.6 17.6 3 16.8l2.2-1.6-2.7-1.7ZM9 11.2 7.3 5.5l2-.6 4.6 4.5"/></svg><?= t('there.tab.fly') ?></button>
                        <button type="button" role="tab" id="kroute-tab-drive" aria-controls="kroute-drive" aria-selected="false" data-mode="drive"><svg class="kr-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16H3ZM3 16v2.5h3V16M18 16v2.5h3V16M3 12.5h18"/><circle cx="7" cy="14" r="1"/><circle cx="17" cy="14" r="1"/></svg><?= t('there.tab.drive') ?></button>
                    </div>
                    <ol class="kroute-steps" id="kroute-fly" role="tabpanel" aria-labelledby="kroute-tab-fly" data-steps="fly">
                        <li data-step="0"><span class="kr-badge kr-red"><svg viewBox="0 0 24 24"><path d="M2.5 13.5 21 7.5c1-.3 1.6.9.7 1.4L5.6 17.6 3 16.8l2.2-1.6-2.7-1.7ZM9 11.2 7.3 5.5l2-.6 4.6 4.5"/></svg></span><div><b><?= t('there.fly.land') ?></b><span><?= t('there.fly.land_text') ?></span></div><em><?= t('there.fly.land_time') ?></em></li>
                        <li data-step="1"><span class="kr-badge kr-black"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg></span><div><b><?= t('there.fly.pickup') ?></b><span><?= t('there.fly.pickup_text') ?></span></div><em><?= t('there.fly.pickup_place') ?></em></li>
                        <li data-step="2"><span class="kr-badge kr-green"><svg viewBox="0 0 24 24"><path d="M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16H3ZM3 12.5h18"/></svg></span><div><b><bdi>Malindi → Galana Farm</bdi></b><span><?= t('there.farm_text') ?></span></div><em><?= t('route.farm') ?></em></li>
                    </ol>
                    <ol class="kroute-steps" id="kroute-drive" role="tabpanel" aria-labelledby="kroute-tab-drive" data-steps="drive" hidden>
                        <li data-step="0"><span class="kr-badge kr-red"><svg viewBox="0 0 24 24"><path d="M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16H3ZM3 12.5h18"/></svg></span><div><b><bdi>Mombasa → Malindi</bdi></b><span><?= t('there.drive.coast_text') ?></span></div><em><?= t('route.coast') ?></em></li>
                        <li data-step="1"><span class="kr-badge kr-green"><svg viewBox="0 0 24 24"><path d="M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16H3ZM3 12.5h18"/></svg></span><div><b><bdi>Malindi → Galana Farm</bdi></b><span><?= t('there.farm_text') ?></span></div><em><?= t('route.farm') ?></em></li>
                        <li data-step="2"><span class="kr-badge kr-black"><svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.4"/></svg></span><div><b lang="sw">Karibu Galana!</b><span><?= t('there.drive.arrived_text') ?></span></div><em><?= t('there.drive.total') ?></em></li>
                    </ol>
                </div>
                <p class="routes-note"><?= t('there.note') ?></p>
                <div class="getting-there-links">
                    <a class="pill-link pill-link-solid" href="<?= e($mapLinks['galana']) ?>" target="_blank" rel="noopener noreferrer"><?= t('there.maps') ?> <?= icon('diagonal') ?></a>
                </div>
            </div>
            <figure class="map-card">
                <?php require __DIR__.'/../src/views/galana-map.php'; ?>
                <figcaption>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></figcaption>
            </figure>
        </div>
    </section>
    <section class="book" id="book" aria-labelledby="<?= $confirmation ? 'confirmation-title' : 'booking-title' ?>">
        <div class="book-inner">
            <div class="book-intro">
                <p class="section-kicker"><span aria-hidden="true"></span><?= t('hero.book') ?></p>
                <p class="book-karibu" lang="sw" aria-hidden="true"><bdi>Karibu!</bdi></p>
                <h2 class="section-title" id="booking-title"><?= t('book.title') ?></h2>
                <p class="section-lead"><?= t('book.lead') ?></p>
                <span class="kbeads" aria-hidden="true"></span>
                <?php
                // The facts, as a paper ticket with a tear-off stub. The stub holds the booking reference: dots until
                // you book, then your own, in groups of six; the stamp changes from Free to Booked.
                $passRef = $confirmation ? strtoupper((string)$confirmation['reference']) : '';
                $passCode = str_starts_with($passRef, 'NY-') ? str_split(substr($passRef, 3), 6) : array_fill(0, 4, '······');
                ?>
                <div class="pass<?= $passRef !== '' ? ' is-booked' : '' ?>" data-pass>
                    <div class="pass-main">
                        <p class="pass-head"><span class="kflag" aria-hidden="true"></span><?= t('pass.head') ?></p>
                        <p class="pass-route" role="img" aria-label="<?= t('pass.from') ?>: <?= t('pass.anywhere') ?>. <?= t('pass.to') ?>: Galana Farm"><span class="pass-from"><small><?= t('pass.from') ?></small><span class="pf-cities" aria-hidden="true"><b>Nairobi</b><b>Mombasa</b><b>Malindi</b><b><?= t('pass.anywhere') ?></b></span></span><svg viewBox="0 0 90 20" aria-hidden="true"><path d="M2 10h76" stroke-dasharray="4 5"/><path d="M72 4l8 6-8 6"/></svg><span class="to"><small><?= t('pass.to') ?></small>Galana Farm</span></p>
                        <p class="pass-world"><span class="pw-globe" aria-hidden="true">🌍</span><span>Nairobi · Mombasa · Malindi · <?= t('pass.world') ?> <bdi lang="sw">Karibu!</bdi></span></p>
                        <ul class="pass-facts">
                            <li><span class="pass-key"><?= t('pass.entry') ?></span><strong><?= t('pass.entry_value') ?></strong></li>
                            <li><span class="pass-key"><?= t('pass.start') ?></span><strong><?= t('pass.start_value', $visitTimes) ?></strong></li>
                            <li><span class="pass-key"><?= t('pass.who') ?></span><strong><?= t('pass.who_value') ?></strong></li>
                            <li><span class="pass-key"><?= t('pass.request') ?></span><strong><?= t('pass.request_value') ?></strong></li>
                        </ul>
                    </div>
                    <div class="pass-stub">
                        <span class="pass-key"><?= t('pass.ref') ?></span>
                        <span class="pass-code"<?= $passRef !== '' ? ' aria-label="'.t('confirmation.reference').' '.e($passRef).'"' : ' aria-hidden="true"' ?>><span>NY-</span><?php foreach ($passCode as $part): ?><span><?= e($part) ?></span><?php endforeach ?></span>
                        <span class="pass-note" aria-hidden="true"><?= t($passRef !== '' ? 'pass.note_booked' : 'pass.note') ?></span>
                        <span class="pass-bars" aria-hidden="true"></span>
                    </div>
                    <svg class="pass-stamp" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                        <defs><path id="pass-ring" d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0"/></defs>
                        <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="3"/>
                        <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" stroke-width="1.6"/>
                        <text class="pass-stamp-ring"><textPath href="#pass-ring" textLength="252" lengthAdjust="spacing">GALANA FARM · DAY VISIT · KENYA ·</textPath></text>
                        <text class="pass-stamp-word" x="60" y="66" text-anchor="middle" textLength="<?= $passRef !== '' ? 50 : 40 ?>" lengthAdjust="spacingAndGlyphs"><?= $passRef !== '' ? 'BOOKED' : 'FREE' ?></text>
                    </svg>
                </div>
            </div>
            <div class="book-card">
            <div id="form-view" <?= $confirmation ? 'hidden' : '' ?>>
                <form id="booking-form" method="post" action="<?= e(siteLink('/')) ?>#book" novalidate>
                    <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>"><input type="hidden" name="submissionToken" value="<?= e($token) ?>">
                    <div id="error-summary" class="error-summary" role="alert" tabindex="-1" <?= $errors ? '' : 'hidden' ?>><?= e(implode(' ', $errors)) ?></div>
                    <div class="form-grid">
                        <div class="field"><label for="full-name"><?= t('booking.full_name') ?> <span aria-hidden="true">*</span></label><input id="full-name" name="fullName" value="<?= e($input['fullName'] ?? '') ?>" type="text" autocomplete="name" maxlength="120" required placeholder="<?= t('booking.full_name_example') ?>" aria-describedby="full-name-error"><span class="field-error" id="full-name-error"><?= e($errors['fullName'] ?? '') ?></span></div>
                        <div class="field"><label for="organization"><?= t('booking.organization') ?></label><input id="organization" name="organization" value="<?= e($input['organization'] ?? '') ?>" type="text" autocomplete="organization" maxlength="120" placeholder="<?= t('booking.organization_example') ?>" aria-describedby="organization-error"><span class="field-error" id="organization-error"><?= e($errors['organization'] ?? '') ?></span></div>
                        <div class="field"><label for="phone"><?= t('booking.phone') ?> <span aria-hidden="true">*</span></label><input id="phone" name="phone" value="<?= e($input['phone'] ?? '') ?>" type="tel" autocomplete="tel" maxlength="24" required placeholder="<?= t('booking.phone_example') ?>" aria-describedby="phone-error"><span class="field-error" id="phone-error"><?= e($errors['phone'] ?? '') ?></span></div>
                        <div class="field"><label for="email"><?= t('booking.email') ?></label><input id="email" name="email" value="<?= e($input['email'] ?? '') ?>" type="email" autocomplete="email" maxlength="254" placeholder="<?= t('booking.email_example') ?>" aria-describedby="email-error"><span class="field-error" id="email-error"><?= e($errors['email'] ?? '') ?></span></div>
                        <input id="location" name="location" type="hidden" value="<?= e($formLocation) ?>">
                        <span class="field-error" id="location-error" hidden><?= e($errors['location'] ?? '') ?></span>
                        <div class="field"><label for="visit-date"><?= t('booking.visit_date') ?> <span aria-hidden="true">*</span></label><input id="visit-date" name="visitDate" value="<?= e($input['visitDate'] ?? '') ?>" type="date" required aria-describedby="visit-date-error"><span class="field-error" id="visit-date-error"><?= e($errors['visitDate'] ?? '') ?></span></div>
                        <div class="field"><label for="time-slot"><?= t('booking.time_slot') ?> <span aria-hidden="true">*</span></label><select id="time-slot" name="timeSlot" required aria-describedby="time-slot-error schedule-note"><option value=""><?= t('booking.select_time') ?></option><?php foreach ($schedule[$formLocation]['slots'] ?? [] as $time): ?><option value="<?= e($time) ?>" <?= ($input['timeSlot'] ?? '') === $time ? 'selected' : '' ?>><?= e($siteText->time($time)) ?></option><?php endforeach; ?></select><span class="field-error" id="time-slot-error"><?= e($errors['timeSlot'] ?? '') ?></span></div>
                        <p class="schedule-note full" id="schedule-note"><?= icon('clock') ?> <?= t('booking.schedule_note') ?></p>
                        <div class="field full attendee-field"><div><label for="attendees"><?= t('booking.attendees') ?> <span aria-hidden="true">*</span></label><p class="field-hint" id="attendee-hint"><?= t('booking.attendees_hint') ?></p></div><div><input id="attendees" name="attendees" type="number" min="1" step="1" value="<?= e($input['attendees'] ?? '1') ?>" required aria-describedby="attendee-hint attendees-error"><span class="field-error" id="attendees-error"><?= e($errors['attendees'] ?? '') ?></span></div></div>
                    </div>
                    <label class="checkbox-label"><input id="transport-requested" name="transportRequested" type="checkbox" aria-labelledby="transport-label" aria-describedby="transport-hint transport-requested-error" <?= ($input['transportRequested'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong id="transport-label"><?= t('booking.transport') ?></strong><span id="transport-hint"><?= t('booking.transport_hint') ?></span></span></label>
                    <span class="field-error" id="transport-requested-error"><?= e($errors['transportRequested'] ?? '') ?></span>
                    <div id="overnight-option"><label class="checkbox-label"><input id="overnight" aria-describedby="overnight-error overnight-hint" name="overnight" type="checkbox" <?= ($input['overnight'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong><?= icon('moon') ?> <?= t('booking.overnight') ?></strong><span id="overnight-hint"><?= t('booking.overnight_hint') ?></span></span></label></div>
                    <span class="field-error" id="overnight-error"><?= e($errors['overnight'] ?? '') ?></span>
                    <button class="submit-button" type="submit"><span id="submit-label"><?= t('booking.submit') ?></span><span class="spinner" hidden></span><?= icon('arrow', 'submit-arrow') ?></button>
                    <p class="privacy-note"><?= t('booking.privacy_note_html', ['privacy_url' => siteLink('/privacy')]) ?></p>
                    <p class="required-note"><?= t('booking.required_note') ?></p>
                </form>
            </div>
            <div id="confirmation-view" <?= $confirmation ? '' : 'hidden' ?>><div class="confirmation-icon"><?= icon('check') ?></div><p class="eyebrow"><?= t('confirmation.eyebrow') ?></p><h2 id="confirmation-title" tabindex="-1"><?= t('confirmation.title') ?></h2><p class="confirmation-subtitle"><?= t('confirmation.subtitle') ?></p><div class="confirmation-preview"><strong><?= t('confirmation.status') ?></strong></div><div class="reference-label"><?= t('confirmation.reference') ?><strong><?= e($confirmation['reference'] ?? '') ?></strong></div><dl id="confirmation-details"><?php if ($confirmation): $notProvided = $siteText->text('confirmation.not_provided'); $rows = ['name' => $confirmation['full_name'], 'organization' => ($confirmation['organization'] ?? '') !== '' ? $confirmation['organization'] : $notProvided, 'email' => $confirmation['email'] ?? $notProvided, 'destination' => $schedule[$confirmation['destination']]['name'], 'visit_date' => $siteText->date($confirmation['visit_date']), 'time' => $siteText->text('confirmation.time_zone', ['time' => $siteText->time($confirmation['booked_time'])]), 'attendees' => (string)$confirmation['attendees'], 'transport' => $siteText->text(!empty($confirmation['transport_requested']) ? 'confirmation.transport_requested' : 'confirmation.transport_not_requested'), 'phone' => '••• ••• '.substr($confirmation['phone'], -3)]; if ($confirmation['overnight']) $rows['overnight'] = $siteText->text('confirmation.requested'); foreach ($rows as $label => $value): ?><div><dt><?= t('confirmation.'.$label) ?></dt><dd><?= e($value) ?></dd></div><?php endforeach; endif; ?></dl><?php require __DIR__.'/../src/confirmation-contacts.php'; ?><a class="confirmation-close" href="<?= e(siteLink('/')) ?>#book"><?= t('confirmation.back') ?></a></div>
            </div>
        </div>
    </section>
    <?php
    // FAQ: one closed box after the booking form. Clicking it opens every question; until then it takes one line.
    $faq = ['cost', 'when', 'children', 'night', 'transport', 'bring', 'change', 'id'];
    $faqValues = $visitTimes + ['caller' => implode(', ', array_column(array_filter($visitTeam, fn($person) => $person['phone_public']), 'name')), 'team' => implode(', ', array_column($visitTeam, 'name'))];
    ?>
    <section class="questions kfaq" id="questions" aria-labelledby="questions-title">
        <details class="kfaq-box">
            <summary class="kfaq-head">
                <span class="kfaq-title"><span class="kflag" aria-hidden="true"></span><span id="questions-title"><?= t('faq.title') ?></span></span>
                <span class="kfaq-sub"><strong><?= t('faq.heading') ?></strong><span><?= t('faq.count', ['count' => count($faq)]) ?></span></span>
                <span class="kfaq-plus" aria-hidden="true"></span>
            </summary>
            <div class="kfaq-body">
                <div class="faq">
                    <?php foreach ($faq as $question): ?>
                    <details class="faq-item"><summary><?= t("faq.$question.question") ?><span class="faq-sign" aria-hidden="true"></span></summary><div class="faq-answer"><p><?= t("faq.$question.answer", $faqValues) ?></p></div></details>
                    <?php endforeach; ?>
                </div>
                <div class="kfaq-contact">
                    <p><?= t('faq.contact') ?></p>
                    <ul class="team">
                        <?php foreach ($visitTeam as $person): ?>
                        <li><strong><?= e($person['name']) ?></strong><?php if ($person['phone_public']): ?><a href="tel:<?= e($person['tel']) ?>"><?= e($person['phone']) ?></a><?php endif; ?><a href="mailto:<?= e($person['email']) ?>"><?= e($person['email']) ?></a></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
            </div>
        </details>
    </section>
</main>
<footer class="footer wrap">
    <div class="footer-top"><div class="footer-brand"><img src="/assets/nyumba-group.svg" alt="Nyumba Group" width="60" height="82"><div><strong>Visit Galana</strong><span><?= t('footer.tagline') ?></span></div></div><div class="footer-links"><?php if ($siteLanguage === 'en'): ?><a href="/education-new">Education</a><?php endif ?><a href="#book"><?= t('nav.book') ?></a><a href="<?= e(siteLink('/privacy')) ?>"><?= t('footer.privacy') ?></a></div></div>
    <div class="footer-bottom"><span>© <?= date('Y') ?> Nyumba Group</span><span><?= t('footer.product') ?></span></div>
</footer>
</body>
</html>
