<?php
declare(strict_types=1);
require_once __DIR__.'/escape.php';
// Visitor analytics through Umami, which runs on its own server; nginx serves its tracker and collector at /insights/.
// UMAMI_WEBSITE_ID turns it on (empty: no tracking, as in development and tests). Only visitor pages call script():
// the homepage and the privacy notice, never feedback, decision or admin pages.
// Staff are not counted: a browser that has opened the admin keeps the STAFF_COOKIE (see staffSeen) and gets no tracker.
final class Analytics {
    public const STAFF_COOKIE = 'visit_staff';

    public static function websiteId(): ?string {
        $id = strtolower(trim(getenv('UMAMI_WEBSITE_ID') ?: ''));
        return preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/D', $id) ? $id : null;
    }

    public static function isStaff(): bool { return ($_COOKIE[self::STAFF_COOKIE] ?? '') === '1'; }

    // The <script> tag for public/assets/analytics.js, which loads Umami's tracker; empty when tracking is off.
    public static function script(string $src): string {
        $id = self::websiteId();
        if ($id === null || self::isStaff()) return '';
        return '<script src="'.e($src).'" data-website-id="'.e($id).'"></script>';
    }

    // Marks this browser as staff for 400 days (the longest browsers keep a cookie), so its visits are not counted.
    public static function staffSeen(bool $secure): void {
        if (self::isStaff() || headers_sent()) return;
        setcookie(self::STAFF_COOKIE, '1', ['expires' => time() + 400 * 86400, 'path' => '/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Lax']);
    }
}
