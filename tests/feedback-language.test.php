<?php
declare(strict_types=1);
// The feedback invitation is written in the booking's language and links to the feedback form under that language's
// address; the form's server messages follow the page's language. Private tokens stay out of the server's logs.
require __DIR__.'/../src/BookingDecisions.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
$english = ['id' => 1, 'reference' => 'NY-TEST', 'full_name' => 'Alex Martin', 'phone' => '+254700000000', 'email' => 'alex@example.com', 'organization' => '', 'destination' => 'galana', 'visit_date' => '2099-05-01', 'booked_time' => '09:00', 'attendees' => 3, 'overnight' => 0, 'transport_requested' => 0];
$french = $english + ['language' => 'fr'];

// The invitation email
$invitation = FeedbackEmail::payload($french, 'https://visits.example.com/fr/feedback?token=abc');
check($invitation['subject'] === 'Comment s’est passée votre visite à Galana Farm ?', 'French feedback subject');
check(str_starts_with($invitation['text'], "Bonjour Alex Martin,\nVous avez récemment réservé une visite à Galana Farm."), 'French feedback greeting and intro');
check(str_contains($invitation['text'], 'Date de la visite : ven. 1 mai 2099'), 'French date and detail label');
check(str_contains($invitation['text'], 'Donner votre avis') && str_contains($invitation['text'], 'https://visits.example.com/fr/feedback?token=abc'), 'French action label and link');
check(str_contains($invitation['html'], '<html lang="fr" dir="ltr">') && str_contains($invitation['html'], 'L’équipe Nyumba'), 'French email frame');
check(!preg_match('/\b(Hi|feedback|Visit date|Overnight|Warm regards)\b/', str_replace('/feedback?', '', $invitation['text'].$invitation['html'])), 'No English left in the French invitation');
check(str_contains(FeedbackEmail::payload(['overnight' => 1] + $french, 'x')['text'], 'ven. 1 mai 2099 · Séjour d’une nuit'), 'French overnight note');
$plain = FeedbackEmail::payload($english, 'https://visits.example.com/feedback?token=abc');
check($plain['subject'] === 'How was your visit to Galana Farm?' && str_starts_with($plain['text'], "Hi Alex Martin,\nYou recently booked a visit to Galana Farm."), 'English invitation unchanged');
check(str_contains(FeedbackEmail::payload(['overnight' => 1] + $english, 'x')['text'], 'Fri 1 May 2099 · Overnight stay'), 'English overnight note unchanged');
$arabic = FeedbackEmail::payload(['language' => 'ar'] + $english, 'x');
check($arabic['subject'] === 'كيف كانت زيارتك إلى Galana Farm؟' && str_contains($arabic['html'], '<html lang="ar" dir="rtl">'), 'Arabic invitation, right to left');
check(str_starts_with(FeedbackEmail::payload(['language' => 'xx'] + $english, 'x')['text'], 'Hi Alex Martin,'), 'A language without a catalogue falls back to English');

// The link scheduled for each booking language, and the form's messages
putenv('FEEDBACK_EMAIL_ENABLED=1'); putenv('BOOKING_EMAIL_ENABLED=0'); putenv('BOOKING_SITE_URL=https://visits.example.com');
$directory = sys_get_temp_dir().'/nyumba-feedback-language-'.bin2hex(random_bytes(8));
$path = $directory.'/bookings.sqlite';
try {
    $ada = UserStore::open($path)->add(['name' => 'Ada Admin', 'email' => 'ada@example.test', 'phone' => '0711000002', 'role' => 'admin']);
    $store = new BookingStore($path);
    $db = new PDO('sqlite:'.$path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $input = ['fullName' => 'Vera Visitor', 'phone' => '0712345678', 'email' => 'vera@example.test', 'location' => 'galana', 'visitDate' => '2099-05-01', 'timeSlot' => '10:00', 'attendees' => '2', 'overnight' => false, 'arrivalDate' => null, 'departureDate' => null, 'overnightGuests' => null, 'organization' => null];
    $links = [];
    foreach (['fr' => 'french', 'en' => 'english'] as $language => $token) {
        $booking = $store->create($input, $token, $language);
        (new BookingDecisions($db))->decide($booking['id'], $ada, 'confirmed', null, 'first', strtotime('2099-04-30T09:00:00Z'));
        $payload = json_decode($db->query("SELECT payload FROM booking_emails WHERE kind = 'feedback' AND booking_id = ".(int)$booking['id'])->fetchColumn(), true);
        preg_match('#https://visits\.example\.com/\S+#', $payload['text'], $match);
        $links[$language] = [$match[0], $payload['subject']];
    }
    check((bool)preg_match('#^https://visits\.example\.com/fr/feedback\?token=[a-f0-9]{64}$#D', $links['fr'][0]), 'French invitation links to the French feedback address');
    check($links['fr'][1] === 'Comment s’est passée votre visite à Galana Farm ?', 'Queued French invitation is French');
    check((bool)preg_match('#^https://visits\.example\.com/feedback\?token=[a-f0-9]{64}$#D', $links['en'][0]), 'English invitation keeps the unprefixed address');
    $token = substr($links['fr'][0], -64);
    $feedback = new Feedback($db);
    $errors = $feedback->submit($token, ['attendance' => 'attended', 'rating' => '9', 'comments' => str_repeat('x', 2001)], 'fr');
    check($errors === ['rating' => 'Choisissez une note de 1 à 5.', 'comments' => 'Texte simple uniquement, 2 000 caractères au maximum.'], 'French form messages');
    check($feedback->submit($token, [], 'fr') === ['attendance' => 'Dites-nous si vous êtes venu ou non.'], 'French attendance message');
    check($feedback->submit($token, [])['attendance'] === 'Please tell us whether you attended.', 'English form messages by default');
} finally {
    unset($store, $db, $feedback); foreach (glob($directory.'/*') ?: [] as $file) @unlink($file); @rmdir($directory);
}

// Production logs: the access log records the path without its query string, under any language prefix, and the
// error log only records critical errors, so /fr/feedback?token=... never reaches either.
$nginx = file_get_contents(__DIR__.'/../ops/gcp/jayram.org.conf');
check((bool)preg_match('/^log_format visit_nyumba [^;]*"\$request_method \$uri \$server_protocol"[^;]*;/m', $nginx), 'Access log records $uri, which has no query string');
preg_match_all('/^\s*(?:log_format|access_log)\b[^;]*;/m', $nginx, $logLines);
check(!preg_match('/\$(?:request_uri|args|query_string|arg_\w+|request)\b/', implode("\n", $logLines[0])), 'No log line records the query string');
check((bool)preg_match('/^\s*error_log \S+ crit;/m', $nginx), 'Error log keeps to critical errors');
check(!preg_match('#location[^{]*feedback#', preg_replace('#location ~ \^/v\[123\]/feedback\$ \{[^}]*\}#', '', $nginx)), 'No feedback-specific location that could log differently under a prefix');

echo "PASS feedback in the booking's language: French invitation and link, French form messages, tokens out of logs\n";
