<?php
declare(strict_types=1);
require __DIR__.'/../src/Translator.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
// A small catalogue pair, so the rules are checked without depending on the real wording.
$dir = sys_get_temp_dir().'/nyumba-translation-'.bin2hex(random_bytes(8));
mkdir($dir);
$write = fn(string $language, array $catalogue) => file_put_contents("$dir/$language.php", '<?php return '.var_export($catalogue, true).';');
try {
    $write('en', [
        'greeting' => 'Hello, {name}!',
        'only_english' => 'Only in English',
        'title_html' => 'Visit<br>{place}',
        'people' => ['one' => '{count} person', 'other' => '{count} people'],
        'date.months' => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
        'date.weekdays' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        'date.format.long' => '{weekday} {day} {month} {year}',
        'time.format' => 'g:i a',
    ]);
    $write('fr', [
        'greeting' => 'Bonjour, {name} !',
        'title_html' => 'Visiter<br>{place}',
        'people' => ['one' => '{count} personne', 'other' => '{count} personnes'],
        'date.months' => ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
        'date.weekdays' => ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
        'date.format.long' => '{weekday} {day} {month} {year}',
        'time.format' => 'H:i',
    ]);
    $en = new Translator('en', $dir);
    $fr = new Translator('fr', $dir);
    check($en->text('greeting', ['name' => 'Alex']) === 'Hello, Alex!', 'Placeholders are filled');
    check($fr->text('greeting', ['name' => 'Alex']) === 'Bonjour, Alex !', 'A language uses its own text');
    check($fr->text('only_english') === 'Only in English', 'A missing key falls back to English, not the key');
    echo "PASS text, placeholders and English fallback\n";
    check($en->html('greeting', ['name' => '<Alex & Sam>']) === 'Hello, &lt;Alex &amp; Sam&gt;!', 'Plain text is escaped for a page');
    check($fr->html('title_html', ['place' => '<Galana>']) === 'Visiter<br>&lt;Galana&gt;', 'Markup keys keep their markup but escape filled values');
    echo "PASS only _html keys carry markup onto the page\n";
    check($en->plural('people', 1) === '1 person' && $en->plural('people', 4) === '4 people', 'English plural forms');
    check($fr->plural('people', 0) === '0 personne' && $fr->plural('people', 2) === '2 personnes', 'French counts 0 as singular');
    echo "PASS plural forms follow each language's rules\n";
    check($fr->pick(['en' => 'Route', 'fr' => 'Itinéraire']) === 'Itinéraire', 'Configuration text in the language');
    check($fr->pick(['en' => 'Route']) === 'Route' && $fr->pick('Route') === 'Route', 'Configuration text falls back to English');
    echo "PASS configuration text can carry per-language values\n";
    check($en->date('2099-05-01') === 'Friday 1 May 2099' && $fr->date('2099-05-01') === 'vendredi 1 mai 2099', 'Dates use the catalogue names and pattern');
    check($en->time('09:00') === '9:00 am' && $en->time('16:00') === '4:00 pm' && $fr->time('16:00') === '16:00', 'Times use the catalogue format');
    echo "PASS dates and times are written the language's way\n";
    $script = $fr->script(['greeting', 'only_', 'people']);
    check($script === ['greeting' => 'Bonjour, {name} !', 'only_english' => 'Only in English', 'people' => ['one' => '{count} personne', 'other' => '{count} personnes']], 'Browser text is chosen by key prefix, with English fallback and placeholders left to fill');
    echo "PASS the browser gets its text from the catalogue\n";
    check(in_array('fr is missing only_english', $fr->problems(), true), 'A missing key is reported');
    $write('fr', ['greeting' => 'Bonjour, {nom} !', 'people' => ['one' => '{count} personne'], 'date.months' => ['janvier']] + require "$dir/fr.php");
    $problems = (new Translator('fr', $dir))->problems();
    check(in_array('fr greeting has a placeholder English does not: {nom}', $problems, true), 'An unknown placeholder is reported');
    check(in_array('fr people has no "other" form', $problems, true), 'A plural without its other form is reported');
    check(in_array('fr date.months should list 12 entries', $problems, true), 'A short name list is reported');
    check((new Translator('en', $dir))->problems() === [], 'English is the source, so it has nothing missing');
    echo "PASS the missing-text check reports gaps and stray placeholders\n";
    // The real catalogues: every language file must have everything English has.
    foreach (glob(__DIR__.'/../lang/*.php') as $file) {
        $problems = (new Translator(basename($file, '.php')))->problems();
        check($problems === [], implode("\n", $problems));
    }
    check((new Translator('en'))->text('booking.submit') === 'Book my visit', 'The English catalogue is in lang/en.php');
    echo "PASS every site language catalogue has all the English text\n";
    // The privacy notice is legal text, so every translation says whether a native speaker has reviewed it yet
    // (the convention is in lang/en.php's header).
    $unreviewed = [];
    foreach (glob(__DIR__.'/../lang/*.php') as $file) {
        if (basename($file) === 'en.php') continue;
        $source = file_get_contents($file);
        $flagged = preg_match('#^\s*// NATIVE REVIEW NEEDED: legal text$#m', $source);
        check($flagged || preg_match('#^\s*// NATIVE REVIEWED: \S.*, \d{4}-\d{2}-\d{2}$#m', $source), basename($file).' must mark its privacy text as needing or having had native review');
        if ($flagged) $unreviewed[] = basename($file, '.php');
    }
    echo 'PASS every translated privacy notice is marked for native review'.($unreviewed ? ' (awaiting review: '.implode(', ', $unreviewed).')' : '')."\n";
} finally {
    array_map('unlink', glob("$dir/*.php")); rmdir($dir);
}
