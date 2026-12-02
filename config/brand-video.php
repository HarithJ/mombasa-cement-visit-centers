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
    // Shown in this order on the language prompt, each in its own language.
    'languages' => [
        'en' => ['label' => 'English', 'master' => 'brand-video-english.mp4'],
        'sw' => ['label' => 'Kiswahili', 'master' => 'brand-video_swahili.mp4'],
        'fr' => ['label' => 'Français', 'master' => 'brand-video-french.mp4'],
        'es' => ['label' => 'Español', 'master' => 'brand-video-spanish.mp4'],
        'de' => ['label' => 'Deutsch', 'master' => 'brand-video-german.mp4'],
        'it' => ['label' => 'Italiano', 'master' => 'brand-video-italian.mp4'],
        'ar' => ['label' => 'العربية', 'master' => 'brand-video-arabic.mp4'],
        'hi' => ['label' => 'हिन्दी', 'master' => 'brand-video_hindi.mp4'],
        'zh' => ['label' => '中文', 'master' => 'brand-video_chinese.mp4'],
    ],
];
