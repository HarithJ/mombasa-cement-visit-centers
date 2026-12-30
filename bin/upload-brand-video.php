<?php
declare(strict_types=1);
// Encodes every dubbed master in brand-video/ and uploads it to Google Cloud Storage.
// Usage: php bin/upload-brand-video.php [--dry-run]
// Needs ffmpeg and an authenticated gcloud with write access to the bucket in config/brand-video.php.
// Never overwrites a file already in the bucket: browsers cache each URL for a year, so a changed
// master needs a new 'version' in config/brand-video.php, not a replaced file. Languages already
// uploaded at this version are skipped, so adding a dub only uploads the new one.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$config = require __DIR__.'/../config/brand-video.php';
$dryRun = in_array('--dry-run', $argv, true);
$masters = __DIR__.'/../brand-video';
$work = sys_get_temp_dir().'/brand-video-'.getmypid();
$run = function (array $command) use ($dryRun): void {
    $line = implode(' ', array_map('escapeshellarg', $command));
    echo "$ $line\n";
    if ($dryRun) return;
    passthru($line, $status);
    if ($status !== 0) { fwrite(STDERR, "Command failed with exit code $status.\n"); exit(1); }
};
// Check every master before encoding anything, so a missing file never leaves a half-finished upload.
$pending = [];
foreach ($config['languages'] as $code => $language) {
    if (!is_file($masters.'/'.$language['master'])) { fwrite(STDERR, "Missing master brand-video/{$language['master']} for $code.\n"); exit(1); }
    $target = "gs://{$config['bucket']}/{$config['folder']}/brand-video-$code-{$config['version']}.mp4";
    exec('gcloud storage objects describe '.escapeshellarg($target).' --format='.escapeshellarg('value(name)').' 2>/dev/null', $output, $exists);
    if ($exists === 0) { echo "Skipping $code: $target is already uploaded (bump 'version' to replace a changed cut).\n"; continue; }
    $pending[$code] = $language;
}
if (!$pending) { echo "Nothing to upload.\n"; exit(0); }
if (!$dryRun && !is_dir($work) && !mkdir($work, 0700, true)) { fwrite(STDERR, "Could not create $work.\n"); exit(1); }
foreach ($pending as $code => $language) {
    $name = "brand-video-$code-{$config['version']}.mp4";
    $target = "gs://{$config['bucket']}/{$config['folder']}/$name";
    // Same settings as the original single film: small enough for phones, and +faststart so it starts before it finishes downloading.
    $run(['ffmpeg', '-v', 'error', '-y', '-i', $masters.'/'.$language['master'], '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', "$work/$name"]);
    $run(['gcloud', 'storage', 'cp', "$work/$name", $target, '--content-type=video/mp4', '--cache-control=public, max-age=31536000, immutable']);
    if (!$dryRun) unlink("$work/$name");
}
if (!$dryRun) rmdir($work);
echo "Uploaded. Public URLs: https://storage.googleapis.com/{$config['bucket']}/{$config['folder']}/brand-video-{code}-{$config['version']}.mp4\n";
