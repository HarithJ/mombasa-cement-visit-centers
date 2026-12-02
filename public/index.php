<?php
declare(strict_types=1);
if (preg_match('#^/admin(?:/|$)#', parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '')) { require __DIR__.'/../src/admin-web.php'; exit; }
$uiVersion = 'v3';
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/feedback') { require __DIR__.'/../src/feedback-web.php'; exit; }
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/decide') { require __DIR__.'/../src/decide-web.php'; exit; }
if (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) === '/privacy') { require __DIR__.'/../src/privacy-web.php'; exit; }
require __DIR__.'/../src/web.php';
// Stylesheets and scripts carry a hash of their contents, so browsers fetch a fresh copy after each deploy
// instead of reusing a cached old one (the server sends no Cache-Control for static files).
function asset(string $file): string { return 'assets/'.$file.'?v='.substr(md5_file(__DIR__.'/assets/'.$file) ?: '', 0, 8); }
function e(string $value): string { return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function photoVariants(string $path): array {
    $variants = [];
    foreach ([360, 720, 1024] as $width) {
        $variant = dirname($path).'/responsive/'.pathinfo($path, PATHINFO_FILENAME).'-'.$width.'.webp';
        if (is_file(__DIR__.'/'.$variant)) $variants[$width] = $variant;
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
    return '<svg class="icon '.e($class).'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'.$paths[$name].'</svg>';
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
// Link previews (WhatsApp, social apps) need absolute URLs, so they use the canonical site URL when it is configured.
require_once __DIR__.'/../src/SiteUrl.php';
try { $siteUrl = SiteUrl::canonical(); } catch (RuntimeException) { $siteUrl = null; }
$shareDescription = 'Discover soil health, wildlife, agriculture and agro-tourism at Galana Farm, near Malindi. Book a day visit, with an overnight stay on request.';
$destinations = [
    'galana' => ['name' => 'Galana Farm', 'category' => 'SOIL HEALTH | WILDLIFE | AGRICULTURE | AGRO-TOURISM', 'description' => 'Trade the everyday for open fields. Discover agriculture at Galana Farm, with the option to request an overnight stay.'],
];
foreach ($destinations as $id => &$destination) {
    $files = glob(__DIR__.'/assets/photos/'.$id.'/*.{webp,jpg,jpeg,png}', GLOB_BRACE) ?: [];
    sort($files);
    // A destination can list the photographs to show; listing one shows it still, without a gallery.
    if (isset($destination['photos'])) $files = array_values(array_filter($files, fn($path) => in_array(basename($path), $destination['photos'], true)));
    $destination['still'] = count($files) === 1;
    $destination['images'] = array_map(fn($path) => 'assets/photos/'.$id.'/'.basename($path), $files);
    $destination['placeholder'] = !$files;
    if (!$files) $destination['images'] = ['assets/galana-placeholder.svg', 'assets/galana-placeholder.svg'];
    if (count($destination['images']) === 1) $destination['images'][] = $destination['images'][0];
    $destination['variants'] = array_map('photoVariants', $destination['images']);
}
unset($destination);
foreach ($destinations as $id => &$destination) {
    $destination['imageAlts'] = array_map(fn($path) => $photoDescriptions[$id][basename($path)] ?? $destination['name'], $destination['images']);
}
unset($destination);
$formLocation = isset($destinations[$confirmation['destination'] ?? $input['location'] ?? '']) ? ($confirmation['destination'] ?? $input['location']) : 'galana';
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="<?= e($shareDescription) ?>">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Visit Galana">
    <meta property="og:title" content="Visit Galana — Soil health, wildlife, agriculture and agro-tourism">
    <meta property="og:description" content="<?= e($shareDescription) ?>">
<?php if ($siteUrl): ?>
    <meta property="og:url" content="<?= e($siteUrl) ?>/">
    <meta property="og:image" content="<?= e($siteUrl) ?>/assets/share-card.jpg">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Visit Galana: rows of crops at Galana Farm, with the words Soil health, Wildlife, Agriculture, Agro-tourism">
<?php endif; ?>
    <meta name="twitter:card" content="summary_large_image">
    <meta name="robots" content="noindex, nofollow">
    <meta name="theme-color" content="#173f35">
    <title>Visit Galana — A visit that means more</title>
    <link rel="icon" href="assets/nyumba-group.svg" type="image/svg+xml">
    <link rel="stylesheet" href="<?= asset('style.css') ?>">
    <link rel="stylesheet" href="<?= asset('travel.css') ?>">
<?php if ($brandIntro): ?>
    <link rel="stylesheet" href="<?= asset('brand-intro.css') ?>">
    <script src="<?= asset('brand-intro.js') ?>"></script>
<?php endif; ?>
    <noscript><style>.destination-photo > .photo-secondary { display: none; }</style></noscript>
    <script id="booking-state" type="application/json"><?= json_encode($webState, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) ?></script>
    <script id="destination-config" type="application/json"><?= json_encode($schedule, JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
    <script src="<?= asset('app.js') ?>" defer></script>
</head>
<body>
<?php if ($brandIntro): ?>
<div class="brand-intro" id="brand-intro" role="dialog" aria-modal="true" aria-label="Galana brand film" hidden>
    <div class="brand-intro-player">
        <div class="brand-intro-screen"><video class="brand-intro-video" poster="assets/video/brand-video-poster.webp" playsinline preload="none"></video><div class="brand-intro-bar" aria-hidden="true"><span></span></div><button class="brand-intro-sound" type="button" aria-label="Mute the film" hidden><?= icon('sound-on', 'brand-intro-sound-on') ?><?= icon('sound-off', 'brand-intro-sound-off') ?></button>
            <div class="brand-intro-choose" role="group" aria-label="Choose a language for the film">
                <div class="brand-intro-languages">
<?php foreach ($brandVideo['languages'] as $code => $language): ?>
                    <button type="button" lang="<?= e($code) ?>" dir="auto" data-language="<?= e($code) ?>" data-src="<?= e($brandVideoBase.'/brand-video-'.$code.'-'.$brandVideo['version'].'.mp4') ?>"><?= e($language['label']) ?></button>
<?php endforeach; ?>
                </div>
            </div>
        </div>
    </div>
</div>
<?php endif; ?>
<a class="skip-link" href="#destinations">Skip to Galana Farm</a>
<header class="header">
    <div class="header-inner">
        <div class="brand-lockup" aria-label="Nyumba Group">
            <img class="group-logo" src="assets/nyumba-group.svg" alt="Nyumba Group" width="56" height="76">


        </div>
    </div>
</header>
<main>
    <section class="visit-hero" aria-labelledby="hero-title">
        <div class="explorer-hero">
            <img class="explorer-landscape" src="assets/photos/galana/01-farm.webp" srcset="assets/photos/galana/responsive/01-farm-720.webp 720w, assets/photos/galana/responsive/01-farm-1024.webp 1024w, assets/photos/galana/01-farm.webp 1600w" sizes="100vw" alt="Long rows of young crops stretching to the horizon under a soft evening sky at Galana Farm" width="1600" height="900" fetchpriority="high">
            <div class="explorer-shade"></div>
            <div class="explorer-intro wrap"><div class="explorer-heading"><h1 id="hero-title">Visit<br>Galana<span class="hero-spark" aria-hidden="true">✳</span></h1><ul class="explorer-pillars" aria-label="What Galana Farm is about"><li>Soil health</li><li>Wildlife</li><li>Agriculture</li><li>Agro-tourism</li></ul></div><div class="explorer-promise"><a class="explorer-button" href="#destinations">Explore Galana Farm <?= icon('diagonal') ?></a></div></div>
        </div>
        <div class="discovery-heading wrap"><p class="eyebrow">YOUR NEXT EXPERIENCE</p><h2>Good days start<br>with <span>curiosity.</span></h2></div>
        <div class="destinations wrap" id="destinations" aria-label="Galana Farm">
            <?php foreach ($destinations as $id => $destination): $photoSizes = '(max-width: 1000px) calc(100vw - 40px), 62vw'; ?>
            <article class="destination destination-featured" id="place-<?= e($id) ?>" data-destination="<?= e($id) ?>">
                <div class="photo-stack">
                <div class="destination-photo <?= $destination['placeholder'] ? 'placeholder' : '' ?>"<?php if ($destination['still']): ?> data-still<?php endif; ?> data-images="<?= e(json_encode($destination['images'], JSON_THROW_ON_ERROR)) ?>" data-variants="<?= e(json_encode($destination['variants'], JSON_THROW_ON_ERROR)) ?>" data-alts="<?= e(json_encode($destination['imageAlts'] ?? [], JSON_THROW_ON_ERROR)) ?>" tabindex="0" aria-label="<?= e($destination['name']) ?> image gallery. Photos change automatically; use the photo button for the next view.">
                    <img class="photo-primary" src="<?= e($destination['variants'][0][720] ?? $destination['images'][0]) ?>" srcset="<?= e(photoSrcset($destination['variants'][0])) ?>" sizes="<?= e($photoSizes) ?>" decoding="async" alt="<?= $destination['placeholder'] ? 'Illustrated landscape placeholder; destination photography not yet supplied' : e($destination['imageAlts'][0] ?? $destination['name']) ?>" width="800" height="900" fetchpriority="high">
                    <?php if (!$destination['still']): ?>
                    <img class="photo-secondary" decoding="async" alt="<?= $destination['placeholder'] ? 'Alternate crop of an illustrated placeholder, not a destination photograph' : e($destination['imageAlts'][1] ?? $destination['name']) ?>" width="800" height="900">
                    <noscript>
                        <img class="photo-secondary" src="<?= e($destination['variants'][1][720] ?? $destination['images'][1]) ?>" srcset="<?= e(photoSrcset($destination['variants'][1])) ?>" sizes="<?= e($photoSizes) ?>" alt="<?= $destination['placeholder'] ? 'Alternate crop of an illustrated placeholder, not a destination photograph' : e($destination['imageAlts'][1] ?? $destination['name']) ?>" width="800" height="900">
                    </noscript>

                    <?php if ($destination['placeholder']): ?><span class="placeholder-label">Illustration · Photo coming soon</span><?php endif; ?>
                    <?php endif; ?>
                    <div class="photo-bottom"><button class="photo-toggle" type="button" aria-label="Show alternate view of <?= e($destination['name']) ?>" aria-pressed="false"><?= icon('photo') ?><?php if (!$destination['placeholder'] && !$destination['still']): ?><svg class="photo-progress" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength="100" /></svg><?php endif; ?></button></div>
                </div>
                </div>
                <div class="destination-info">
                    <h2><?= e($destination['name']) ?></h2>
                    <p class="destination-description"><?= e($destination['description']) ?></p>
                    <p class="destination-badge"><?= icon('moon') ?> Overnight stays on request</p>
                    <a class="book-button" data-book="<?= e($id) ?>" href="/?book=<?= e($id) ?>">Let’s plan a visit <?= icon('diagonal') ?></a>
                </div>
            </article>
            <?php endforeach; ?>
        </div>
    </section>
    <section class="final-cta reveal" aria-labelledby="cta-title"><div class="wrap final-cta-inner"><div><p class="eyebrow">MAKE ROOM FOR SOMETHING DIFFERENT</p><h2 id="cta-title">See you<br>out there<span aria-hidden="true">↗</span></h2></div><a class="button dark-button" href="#destinations">Explore Galana Farm <?= icon('diagonal') ?></a></div></section>
</main>
<footer class="footer wrap">
    <div class="footer-top"><div class="footer-brand"><img src="assets/nyumba-group.svg" alt="Nyumba Group" width="60" height="82"><div><strong>Visit Galana</strong><span>Places. People. Purpose.</span></div></div><div class="footer-links"><a href="#destinations">Galana Farm</a><a href="/privacy">Privacy notice</a></div></div>
    <div class="footer-bottom"><span>© <?= date('Y') ?> Nyumba Group</span><span>Visit Galana · Day bookings</span></div>
</footer>
<dialog id="booking-dialog" aria-labelledby="<?= $confirmation ? 'confirmation-title' : 'booking-title' ?>" <?= $openForm || $confirmation ? 'open' : '' ?>>
    <div class="dialog-toolbar"><span class="itinerary-label">YOUR NEXT ADVENTURE <span>/ VISIT GALANA</span></span><a role="button" href="/" class="close-button" aria-label="Close booking form"><?= icon('close') ?></a></div>
    <div class="dialog-shell">
        <aside class="booking-aside"><img id="booking-image" src="assets/galana-placeholder.svg" alt="" width="500" height="800"><div class="aside-overlay"><p class="eyebrow">THE DESTINATION</p><h2 id="aside-destination"><?= e($destinations[$formLocation]['name']) ?></h2><p>Something different<br>to look forward to.</p><span><?= icon('leaf') ?> Visit Galana</span></div></aside>
        <div class="booking-main">
            <div id="form-view" <?= $confirmation ? 'hidden' : '' ?>>
                <p class="eyebrow dialog-eyebrow">LET’S PLAN YOUR VISIT</p><h2 id="booking-title">Make it a date.</h2><p class="dialog-subtitle">Your people. Your place. Your next day out.</p>
                <div class="prototype-notice"><span class="status-dot"></span><span><strong>Visit bookings</strong> · Your visit is registered after submission.</span></div>
                <form id="booking-form" method="post" action="/" novalidate>
                    <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>"><input type="hidden" name="submissionToken" value="<?= e($token) ?>">
                    <div id="error-summary" class="error-summary" role="alert" tabindex="-1" <?= $errors ? '' : 'hidden' ?>><?= e(implode(' ', $errors)) ?></div>
                    <div class="form-grid">
                        <div class="field"><label for="full-name">Full name <span aria-hidden="true">*</span></label><input id="full-name" name="fullName" value="<?= e($input['fullName'] ?? '') ?>" type="text" autocomplete="name" maxlength="120" required placeholder="e.g. Alex Mwangi" aria-describedby="full-name-error"><span class="field-error" id="full-name-error"><?= e($errors['fullName'] ?? '') ?></span></div>
                        <div class="field"><label for="organization">Organization (optional)</label><input id="organization" name="organization" value="<?= e($input['organization'] ?? '') ?>" type="text" autocomplete="organization" maxlength="120" placeholder="e.g. Mombasa Primary School" aria-describedby="organization-error"><span class="field-error" id="organization-error"><?= e($errors['organization'] ?? '') ?></span></div>
                        <div class="field"><label for="phone">Phone number <span aria-hidden="true">*</span></label><input id="phone" name="phone" value="<?= e($input['phone'] ?? '') ?>" type="tel" autocomplete="tel" maxlength="24" required placeholder="e.g. +254 712 345 678" aria-describedby="phone-error"><span class="field-error" id="phone-error"><?= e($errors['phone'] ?? '') ?></span></div>
                        <div class="field"><label for="email">Email address (optional)</label><input id="email" name="email" value="<?= e($input['email'] ?? '') ?>" type="email" autocomplete="email" maxlength="254" placeholder="e.g. alex@example.com" aria-describedby="email-error"><span class="field-error" id="email-error"><?= e($errors['email'] ?? '') ?></span></div>
                        <input id="location" name="location" type="hidden" value="<?= e($formLocation) ?>">
                        <?php foreach ($destinations as $id => $destination): ?><span hidden data-location-meta="<?= e($id) ?>" data-map-url="<?= e($mapLinks[$id]) ?>" data-route-image="<?= e($routeIllustrations[$id]['image']) ?>" data-route-alt="<?= e($routeIllustrations[$id]['alt']) ?>" data-name="<?= e($destination['name']) ?>"></span><?php endforeach; ?>
                        <span class="field-error" id="location-error" hidden><?= e($errors['location'] ?? '') ?></span>

                        <div class="field"><label for="visit-date">Visit date <span aria-hidden="true">*</span></label><input id="visit-date" name="visitDate" value="<?= e($input['visitDate'] ?? '') ?>" type="date" required aria-describedby="visit-date-error"><span class="field-error" id="visit-date-error"><?= e($errors['visitDate'] ?? '') ?></span></div>
                        <div class="field"><label for="time-slot">Time slot <span aria-hidden="true">*</span></label><select id="time-slot" name="timeSlot" required aria-describedby="time-slot-error schedule-note"><option value="">Select a time</option><?php foreach ($schedule[$formLocation]['slots'] ?? [] as $time): ?><option value="<?= e($time) ?>" <?= ($input['timeSlot'] ?? '') === $time ? 'selected' : '' ?>><?= e(date('g:i a', strtotime($time))) ?></option><?php endforeach; ?></select><span class="field-error" id="time-slot-error"><?= e($errors['timeSlot'] ?? '') ?></span></div>
                        <p class="schedule-note full" id="schedule-note"><?= icon('clock') ?> Africa/Nairobi · Provisional schedule; times are subject to review.</p>
                        <div class="field full attendee-field"><div><label for="attendees">Number of attendees <span aria-hidden="true">*</span></label><p class="field-hint" id="attendee-hint">Include yourself in the total.</p></div><div><input id="attendees" name="attendees" type="number" min="1" step="1" value="<?= e($input['attendees'] ?? '1') ?>" required aria-describedby="attendee-hint attendees-error"><span class="field-error" id="attendees-error"><?= e($errors['attendees'] ?? '') ?></span></div></div>
                    </div>
                    <label class="checkbox-label"><input id="transport-requested" name="transportRequested" type="checkbox" aria-labelledby="transport-label" aria-describedby="transport-hint transport-requested-error" <?= ($input['transportRequested'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong id="transport-label">Arrange transport for my visit</strong><span id="transport-hint">Transport is subject to availability. Our team will contact you to confirm arrangements.</span></span></label>
                    <span class="field-error" id="transport-requested-error"><?= e($errors['transportRequested'] ?? '') ?></span>
                    <div id="overnight-option" <?= ($input['location'] ?? '') === 'galana' ? '' : 'hidden' ?>><label class="checkbox-label"><input id="overnight" aria-describedby="overnight-error" name="overnight" type="checkbox" <?= ($input['overnight'] ?? '') === 'on' ? 'checked' : '' ?>><span class="checkbox-copy"><strong><?= icon('moon') ?> Stay overnight at Galana Farm</strong></span></label></div>
                    <span class="field-error" id="overnight-error"><?= e($errors['overnight'] ?? '') ?></span>
                    <p class="privacy-note">Your name, email address, phone number and visit details are stored to record your visit. Booking emails and SMS may be sent to you and the Galana Farm team to coordinate your visit. <a href="/privacy" target="_blank">Privacy notice</a></p>
                        <div class="destination-location">
                            <details id="inline-map">
                                <summary>View illustrated route <span aria-hidden="true">+</span></summary>
                                <?php $route = $routeIllustrations[$formLocation]; ?>
                                <div id="inline-map-frame" class="inline-map-frame"><a id="route-image-link" href="<?= e($route['image']) ?>" target="_blank" rel="noopener noreferrer" aria-label="Open full-size route illustration in a new tab"><img id="route-image" src="<?= e($route['image']) ?>" alt="<?= e($route['alt']) ?>" width="1774" height="887" loading="lazy"></a><span class="route-image-hint">Illustrated route · Not to scale. Tap the image to enlarge.</span></div>
                            </details>
                            <a id="destination-map" href="<?= e($mapLinks[$formLocation]) ?>" target="_blank" rel="noopener noreferrer"><span><strong id="map-destination-name"><?= e($destinations[$formLocation]['name']) ?></strong><span class="map-action">Open in Google Maps · new tab</span></span><?= icon('diagonal') ?></a>
                        </div>
                    <button class="button submit-button" type="submit"><span id="submit-label">Book my visit</span><span class="spinner" hidden></span><?= icon('arrow', 'submit-arrow') ?></button>
                    <p class="required-note">* Required fields. No ID or email address needed.</p>

                </form>
            </div>
            <div id="confirmation-view" <?= $confirmation ? '' : 'hidden' ?>><div class="confirmation-icon"><?= icon('check') ?></div><p class="eyebrow">YOUR VISIT, AT A GLANCE</p><h2 id="confirmation-title" tabindex="-1">Request received.</h2><p class="confirmation-subtitle">We've sent your request to the Galana team. They'll confirm by email and SMS, usually within a day. Please don't travel until your visit is confirmed.</p><div class="confirmation-preview"><strong>Status: Awaiting confirmation</strong></div><div class="reference-label">BOOKING REFERENCE<strong><?= e($confirmation['reference'] ?? '') ?></strong></div><dl id="confirmation-details"><?php if ($confirmation): $rows = ['Name' => $confirmation['full_name'], 'Organization' => ($confirmation['organization'] ?? '') !== '' ? $confirmation['organization'] : 'Not provided', 'Email' => $confirmation['email'] ?? 'Not provided', 'Destination' => $schedule[$confirmation['destination']]['name'], 'Visit date' => $confirmation['visit_date'], 'Time' => $confirmation['booked_time'].' (Africa/Nairobi)', 'Attendees' => (string)$confirmation['attendees'], 'Transport' => !empty($confirmation['transport_requested']) ? 'Requested (subject to availability)' : 'Not requested', 'Phone' => '••• ••• '.substr($confirmation['phone'], -3)]; if ($confirmation['overnight']) $rows['Overnight stay'] = 'Requested'; foreach ($rows as $label => $value): ?><div><dt><?= e($label) ?></dt><dd><?= e($value) ?></dd></div><?php endforeach; endif; ?></dl><?php require __DIR__.'/../src/confirmation-contacts.php'; ?><button type="button" class="confirmation-close">Back to exploring</button></div>
        </div>
    </div>
</dialog>
<dialog class="photo-lightbox" id="photo-lightbox" aria-labelledby="gallery-title">
    <div class="gallery-header"><div><p class="eyebrow">MOMENTS FROM NYUMBA</p><h2 id="gallery-title"></h2></div><button type="button" id="gallery-close" aria-label="Close photo gallery"><?= icon('close') ?></button></div>
    <div class="gallery-stage"><button type="button" id="gallery-previous" aria-label="Previous photograph">‹</button><img id="gallery-image" alt=""><button type="button" id="gallery-next" aria-label="Next photograph">›</button></div>
    <p id="gallery-count" aria-live="polite"></p>
    <div id="gallery-thumbnails" class="gallery-thumbnails" aria-label="Choose a photograph"></div>
</dialog>
<noscript><div class="noscript-notice">Bookings work without JavaScript. Photo cycling requires JavaScript.</div></noscript>
</body>
</html>
