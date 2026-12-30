<?php
declare(strict_types=1);
// The dubbed brand films, served from Google Cloud Storage rather than our server.
// bin/upload-brand-video.php encodes each master in brand-video/ and uploads it as
// gs://{bucket}/{folder}/brand-video-{code}-{version}.mp4. Files are cached for a year, so after
// changing any master, bump 'version' and run the script again: the new cut gets a new URL.
// The site reads BRAND_VIDEO_BASE_URL instead of the bucket URL when it is set (the browser tests do).
return [
    'bucket' => 'visit-galana-media',
    'folder' => 'brand-video',
    'version' => 'v1',
    // The film's dubs and the site's languages, in this order on the language prompt and the header menu. Read
    // through src/SiteLanguage.php: 'label' is the language's own name (prompt, menu), 'english' its name for staff
    // (admin, staff emails and SMS), 'direction' which way its text runs (the pages' and emails' dir).
    'languages' => [
        'en' => ['label' => 'English', 'english' => 'English', 'direction' => 'ltr', 'master' => 'brand-video-english.mp4'],
        'sw' => ['label' => 'Kiswahili', 'english' => 'Swahili', 'direction' => 'ltr', 'master' => 'brand-video_swahili.mp4'],
        'fr' => ['label' => 'Français', 'english' => 'French', 'direction' => 'ltr', 'master' => 'brand-video-french.mp4'],
        'es' => ['label' => 'Español', 'english' => 'Spanish', 'direction' => 'ltr', 'master' => 'brand-video-spanish.mp4'],
        'de' => ['label' => 'Deutsch', 'english' => 'German', 'direction' => 'ltr', 'master' => 'brand-video-german.mp4'],
        'it' => ['label' => 'Italiano', 'english' => 'Italian', 'direction' => 'ltr', 'master' => 'brand-video-italian.mp4'],
        'ar' => ['label' => 'العربية', 'english' => 'Arabic', 'direction' => 'rtl', 'master' => 'brand-video-arabic.mp4'],
        'hi' => ['label' => 'हिन्दी', 'english' => 'Hindi', 'direction' => 'ltr', 'master' => 'brand-video_hindi.mp4'],
        'zh' => ['label' => '中文', 'english' => 'Chinese', 'direction' => 'ltr', 'master' => 'brand-video_chinese.mp4'],
    ],
];
