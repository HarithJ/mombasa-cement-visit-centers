<?php
declare(strict_types=1);
// Which site language an address asks for, and the address of a page in another language. English lives at the
// unprefixed address (/, /privacy); every other language under its code (/fr/, /fr/privacy). The address alone
// decides the language: nothing looks at the browser's language.
final class SiteLanguage {
    // The site languages in menu order: the brand film's list (config/brand-video.php), limited to the languages
    // that have a catalogue in lang/, so a language goes live by adding its file.
    public static function offered(): array {
        return array_values(array_filter(array_keys(self::languages()), fn($code) => is_file(__DIR__.'/../lang/'.$code.'.php')));
    }

    // A language's own name ("Français"), for the header menu.
    public static function label(string $code): string {
        return self::languages()[$code]['label'] ?? $code;
    }

    // ['language' => 'fr', 'path' => '/privacy'] for the page to serve, or ['redirect' => '/fr/'] for a permanent
    // redirect. A two-letter first segment that is not an offered language is not a prefix: the page is then
    // unknown, and the caller's usual "page not found" answers it. The front controller's own name, /index.php,
    // is the homepage '/', so pages build "this page in language X" from one path.
    public static function route(string $uri): array {
        $route = self::split($uri);
        if (($route['path'] ?? null) === '/index.php') $route['path'] = '/';
        return $route;
    }

    private static function split(string $uri): array {
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        $query = parse_url($uri, PHP_URL_QUERY);
        $query = $query === null || $query === '' ? '' : '?'.$query;
        if (!preg_match('#^/([a-z]{2})(/.*)?$#sD', $path, $match)) return ['language' => 'en', 'path' => $path];
        [$code, $rest] = [$match[1], $match[2] ?? ''];
        // English has no prefix. Browsers read both //host and /\host as another site, so every leading slash and
        // backslash goes: /en//host and /en/\host stay on this site.
        if ($code === 'en') return ['redirect' => '/'.ltrim($rest, '/\\').$query];
        if (!in_array($code, self::offered(), true)) return ['language' => 'en', 'path' => $path];
        if ($rest === '') return ['redirect' => '/'.$code.'/'.$query];
        return ['language' => $code, 'path' => $rest];
    }

    // Which way the language's text runs, for <html dir>: Arabic is right to left, the others left to right.
    // The stylesheets use logical sides (inline-start/end), so the layout follows this one attribute.
    public static function direction(string $language): string {
        return self::languages()[$language]['direction'] ?? 'ltr';
    }

    // The address of $path (an unprefixed site path such as '/' or '/privacy') in $language, with an optional
    // query string. The header menu and the film's language switch use this to build "this page in language X".
    public static function url(string $language, string $path = '/', string $query = ''): string {
        return ($language === 'en' ? '' : '/'.$language).$path.($query === '' ? '' : '?'.ltrim($query, '?'));
    }

    // A language by its English name, for staff: admin and staff messages are English, and not every language's
    // own name reads to staff. An unknown code shows as itself in capitals.
    public static function englishName(string $code): string {
        return self::languages()[$code]['english'] ?? strtoupper($code);
    }

    // Every language's facts, from the one list in config/brand-video.php.
    private static function languages(): array {
        static $languages = null;
        return $languages ??= (require __DIR__.'/../config/brand-video.php')['languages'];
    }
}
