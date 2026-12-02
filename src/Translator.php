<?php
declare(strict_types=1);
require_once __DIR__.'/escape.php';
require_once __DIR__.'/SiteLanguage.php';
// Visitor-facing text in one site language, read from lang/{language}.php (conventions in lang/en.php).
// English is the source catalogue: a key another language lacks shows the English text, never the key.
final class Translator {
    private array $loaded = [];
    private readonly string $directory;

    public function __construct(public readonly string $language = 'en', ?string $directory = null) {
        // The language names a file to load, so it must be a plain two-letter code.
        if (!preg_match('/^[a-z]{2}$/D', $language)) throw new InvalidArgumentException('Not a language code');
        $this->directory = $directory ?? __DIR__.'/../lang';
    }

    // The visitor's text for a booking (emails, SMS, feedback invitation): its booking language, or English when
    // the booking has none or its language is no longer offered.
    public static function forBooking(array $booking): self {
        $language = $booking['language'] ?? 'en';
        return new self(in_array($language, SiteLanguage::offered(), true) ? $language : 'en');
    }

    // Plain text with {placeholders} filled; escape it on output like any other value.
    public function text(string $key, array $values = []): string {
        return self::fill($this->entry($key), $values);
    }

    // Text ready for a page or an attribute. Only keys ending in _html may carry markup (written by us in the
    // catalogue); everything else, and every filled value, is escaped.
    public function html(string $key, array $values = []): string {
        if (!str_ends_with($key, '_html')) return e($this->text($key, $values));
        return self::fill($this->entry($key), array_map(fn($value) => e((string)$value), $values));
    }

    // A plural entry is ['one' => '{count} person', 'other' => '{count} people'], using the CLDR category names
    // (zero, one, two, few, many, other); a form a language doesn't list falls back to its 'other'.
    public function plural(string $key, int $count, array $values = []): string {
        $forms = $this->entry($key);
        return self::fill($forms[self::category($this->language, $count)] ?? $forms['other'], ['count' => $count] + $values);
    }

    // Text in configuration is either one string (the same in every language) or ['en' => ..., 'fr' => ...].
    public function pick(string|array $value): string {
        return is_string($value) ? $value : ($value[$this->language] ?? $value['en']);
    }

    // A Y-m-d date written with the catalogue's own names and pattern (no intl extension needed). The pattern is
    // the catalogue's date.format.{style}, using {day} {month} {month_short} {weekday} {weekday_short} {year}.
    public function date(string $date, string $style = 'long'): string {
        $day = DateTimeImmutable::createFromFormat('!Y-m-d', $date) ?: throw new InvalidArgumentException('Not a date');
        $pattern = $this->text('date.format.'.$style);
        $month = (int)$day->format('n') - 1; $weekday = (int)$day->format('N') - 1;
        // Only the names the pattern uses are looked up.
        $name = fn(string $token, string $key, int $index) => str_contains($pattern, '{'.$token.'}') ? $this->entry($key)[$index] : '';
        return self::fill($pattern, [
            'day' => $day->format('j'), 'year' => $day->format('Y'),
            'month' => $name('month', 'date.months', $month), 'month_short' => $name('month_short', 'date.months_short', $month),
            'weekday' => $name('weekday', 'date.weekdays', $weekday), 'weekday_short' => $name('weekday_short', 'date.weekdays_short', $weekday),
        ]);
    }

    // A HH:MM time slot in the catalogue's time.format (a PHP date() format, so am/pm stays English-only).
    public function time(string $time): string {
        return (DateTimeImmutable::createFromFormat('!H:i', $time) ?: throw new InvalidArgumentException('Not a time'))->format($this->text('time.format'));
    }

    // Entries whose keys start with any of the prefixes, for the page's inline #site-text JSON that the scripts read.
    // Placeholders and plural forms are left for the browser to fill.
    public function script(array $prefixes): array {
        $entries = [];
        foreach (array_keys($this->catalogue('en')) as $key) {
            foreach ($prefixes as $prefix) if (str_starts_with($key, $prefix)) { $entries[$key] = $this->entry($key); break; }
        }
        return $entries;
    }

    // What this language's catalogue lacks or gets wrong against English: the missing-text check.
    public function problems(): array {
        $problems = [];
        $own = $this->catalogue($this->language);
        foreach ($this->catalogue('en') as $key => $english) {
            if (!array_key_exists($key, $own)) { $problems[] = "$this->language is missing $key"; continue; }
            $entry = $own[$key];
            if (is_array($english) && array_is_list($english)) {
                if (!is_array($entry) || count($entry) !== count($english)) $problems[] = "$this->language $key should list ".count($english).' entries';
                continue;
            }
            if (is_array($english) && (!is_array($entry) || !isset($entry['other']))) { $problems[] = "$this->language $key has no \"other\" form"; continue; }
            if (is_string($english) !== is_string($entry)) { $problems[] = "$this->language $key should be ".(is_string($english) ? 'text' : 'plural forms'); continue; }
            $stray = array_diff(self::placeholders($entry), self::placeholders($english));
            if ($stray) $problems[] = "$this->language $key has a placeholder English does not: ".implode(' ', $stray);
        }
        return $problems;
    }

    private static function placeholders(string|array $entry): array {
        preg_match_all('/\{[a-z_]+\}/', implode(' ', (array)$entry), $matches);
        return array_values(array_unique(array_merge($matches[0], is_array($entry) ? ['{count}'] : [])));
    }

    // Integer plural categories for the site languages (CLDR rules, whole numbers only). public/assets/app.js repeats
    // plural() (with Intl.PluralRules) and date() for the browser; the two must agree, so change both together.
    private static function category(string $language, int $count): string {
        return match ($language) {
            'zh' => 'other',
            'fr', 'hi' => $count === 0 || $count === 1 ? 'one' : 'other',
            'ar' => match (true) {
                $count === 0 => 'zero', $count === 1 => 'one', $count === 2 => 'two',
                $count % 100 >= 3 && $count % 100 <= 10 => 'few', $count % 100 >= 11 => 'many', default => 'other',
            },
            default => $count === 1 ? 'one' : 'other',
        };
    }

    private function entry(string $key): mixed {
        return $this->catalogue($this->language)[$key] ?? $this->catalogue('en')[$key]
            ?? throw new LogicException("No English text for $key");
    }

    private function catalogue(string $language): array {
        $path = $this->directory.'/'.$language.'.php';
        return $this->loaded[$language] ??= is_file($path) ? require $path : [];
    }

    // $text with each {name} replaced by $values['name'] (public for English text kept outside the catalogue,
    // such as the staff SMS).
    public static function fill(string $text, array $values): string {
        $pairs = [];
        foreach ($values as $name => $value) $pairs['{'.$name.'}'] = (string)$value;
        return strtr($text, $pairs);
    }
}
