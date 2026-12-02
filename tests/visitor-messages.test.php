<?php
declare(strict_types=1);
// Visitor emails and SMS follow the booking's language; staff messages stay English and say which language the
// visitor booked in. A booking without a stored language reads as English.
require __DIR__.'/../src/BookingDecisions.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
$user = ['id' => 7, 'name' => 'Tom Team', 'email' => 'tom@example.test', 'phone' => '+254711000001'];
$english = ['id' => 1, 'reference' => 'NY-TEST', 'full_name' => 'Alex Martin', 'phone' => '+254700000000', 'email' => 'alex@example.com', 'organization' => '', 'destination' => 'galana', 'visit_date' => '2099-05-01', 'booked_time' => '09:00', 'attendees' => 3, 'overnight' => 0, 'transport_requested' => 0];
$french = $english + ['language' => 'fr'];

// Booking received
$received = BookingEmail::visitorPayload($french);
check($received['subject'] === 'Votre demande de visite à Galana Farm — NY-TEST', 'French received subject');
check(str_starts_with($received['text'], "Bonjour Alex Martin,\nMerci de vouloir visiter Galana Farm le ven. 1 mai 2099 à 09:00 (heure du Kenya)."), 'French received greeting, date and time');
check(str_contains($received['text'], "Date de la visite : ven. 1 mai 2099\nHeure : 09:00 (heure du Kenya)\nParticipants : 3"), 'French detail labels');
check(str_contains($received['text'], 'Statut : En attente de confirmation'), 'French status');
check(str_contains($received['text'], "Bien cordialement,\nL’équipe Nyumba"), 'French sign-off in the plain text');
check(str_contains($received['html'], '<html lang="fr" dir="ltr">') && str_contains($received['html'], 'L’équipe Nyumba') && str_contains($received['html'], 'VENEZ NOUS RENDRE VISITE'), 'French template wording and lang attribute');
check(!preg_match('/\b(Hi|Thanks|Visit date|Warm regards|Booking reference)\b/', $received['text'].$received['html']), 'No English left in the French received email');
// Arabic emails read right to left; their detail labels sit on the right.
$arabic = BookingEmail::visitorPayload($english + ['language' => 'ar']);
check(str_contains($arabic['html'], '<html lang="ar" dir="rtl">') && str_contains($arabic['html'], '<th scope="row" align="right"') && !str_contains($arabic['html'], 'align="left"'), 'Arabic email is right to left');

$withExtras = array_merge($french, ['transport_requested' => 1, 'overnight' => 1]);
check(str_contains(BookingEmail::visitorPayload($withExtras)['text'], "Vous avez aussi demandé un transport et une nuit sur place. Nous confirmerons les deux en même temps que votre visite.\n"), 'French extras line');
check(str_contains(BookingEmail::visitorPayload($withExtras)['text'], 'Transport : Demandé (sous réserve de disponibilité)'), 'French request value');

// Decisions
$confirmed = BookingEmail::decisionVisitorPayload($withExtras, $user, 'confirmed', false);
check($confirmed['subject'] === 'Votre visite à Galana Farm est confirmée — NY-TEST', 'French confirmed subject');
check(str_contains($confirmed['text'], 'Bonne nouvelle : votre visite à Galana Farm le ven. 1 mai 2099 à 09:00 (heure du Kenya) est confirmée.'), 'French confirmed body');
check(str_contains($confirmed['text'], "Transport : Confirmé\n") && str_contains($confirmed['text'], 'Statut : Confirmée'), 'French confirmed details');
check(str_contains($confirmed['html'], '<html lang="fr" dir="ltr">') && str_contains($confirmed['html'], 'Nous avons hâte de vous accueillir.'), 'French confirmed html');
check(str_contains(BookingEmail::decisionVisitorPayload($french, $user, 'confirmed', true)['text'], 'nous avons finalement pu confirmer votre visite'), 'French reversed confirmation');
$rejected = BookingEmail::decisionVisitorPayload($french, $user, 'rejected', false);
check($rejected['subject'] === 'À propos de votre demande de visite à Galana Farm — NY-TEST', 'French rejected subject');
check(str_contains($rejected['text'], "Désolés, nous ne pouvons pas confirmer votre visite à Galana Farm le ven. 1 mai 2099 à 09:00 (heure du Kenya).\nContactez Tom Team pour en parler ou trouver une autre date :"), 'French rejected body names the decider');
check(str_contains($rejected['text'], 'Statut : Non confirmée') && str_contains($rejected['html'], 'Merci de rappeler votre référence de réservation : NY-TEST'), 'French rejected details and footer');
check(BookingEmail::decisionVisitorPayload($french, $user, 'rejected', true)['subject'] === 'Changement concernant votre visite à Galana Farm — NY-TEST', 'French reversed rejection subject');
foreach ([$confirmed, $rejected] as $payload) check(!preg_match('/\b(Hi|Good news|Sorry|Visit date|Warm regards|Booking reference)\b/', $payload['text'].$payload['html']), 'No English left in French decision emails');

// Staff emails stay English and say the visitor's language
$request = BookingEmail::requestPayload($french, $user, 'https://example.com/a', 'https://example.com/r');
check($request['subject'] === 'Please confirm: visit to Galana Farm on Fri 1 May 2099 — NY-TEST', 'Staff request subject stays English');
check(str_contains($request['text'], 'They booked in French, so the emails and SMS we send them are in French.') && str_contains($request['text'], "Language: French\n"), 'Staff request names the language');
check(str_contains($request['html'], '<html lang="en" dir="ltr">') && str_contains($request['html'], 'Warm regards,'), 'Staff request frame stays English');
$team = BookingEmail::decisionTeamPayload($french, $user, $user, 'confirmed', null, false, 'https://example.com/admin');
check(str_contains($team['text'], 'Tom Team confirmed Alex Martin\'s visit to Galana Farm on Fri 1 May 2099 at 9:00 am EAT (3 people).') && str_contains($team['text'], 'Language: French'), 'Staff decision email stays English and names the language');
foreach ([$english, $english + ['language' => 'en']] as $booking) check(!str_contains(BookingEmail::requestPayload($booking, $user, 'a', 'r')['text'], 'Language'), 'English bookings add no language line');

// SMS
check(BookingSms::visitorMessage($french) === "Bonjour Alex Martin, merci pour votre demande de visite à Galana Farm le 1 mai 2099 à 09:00 (heure du Kenya). Elle n'est pas encore confirmée ; nous vous recontacterons rapidement. Réf. NY-TEST.", 'French received SMS');
check(str_contains(BookingSms::visitorMessage($withExtras), 'à 09:00 (heure du Kenya), avec transport et une nuit sur place.'), 'French received SMS with extras');
check(BookingSms::decisionMessage($withExtras, $user, 'confirmed', false) === 'Bonjour Alex Martin, votre visite à Galana Farm le 1 mai 2099 à 09:00 (heure du Kenya) est confirmée, transport et nuit sur place compris. Au plaisir de vous accueillir ! Réf. NY-TEST.', 'French confirmed SMS');
check(BookingSms::decisionMessage($french, $user, 'rejected', false) === 'Bonjour Alex Martin, désolés, nous ne pouvons pas confirmer votre visite à Galana Farm le 1 mai 2099. Contactez Tom Team au +254711000001 ou à tom@example.test. Réf. NY-TEST.', 'French rejected SMS');
check(str_contains(BookingSms::decisionMessage($french, $user, 'rejected', true), 'nous ne pouvons plus vous accueillir pour votre visite'), 'French reversed rejection SMS');
check(BookingSms::adminMessage($withExtras) === 'New visit request: Alex Martin, Galana Farm, 1 May 2099 at 9:00 am EAT, 3 people, transport, overnight, books in French. Awaiting confirmation; see your email to accept or reject. Ref NY-TEST.', 'Staff SMS stays English and names the language');
check(!str_contains(BookingSms::adminMessage($english), 'books in'), 'English bookings add nothing to the staff SMS');
// Latin-script drafts keep their SMS in the GSM 7-bit alphabet (UCS-2 would cut a part to 70 characters), and
// none is left in English.
$gsm = '@£$¥èéùìòÇ'."\n".'ØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà^{}\[~]|€';
$gsmChars = mb_str_split($gsm);
foreach (['sw', 'es', 'de', 'it'] as $language) {
    $booking = ['language' => $language, 'overnight' => 1, 'transport_requested' => 1] + $english;
    $texts = [BookingSms::visitorMessage($english + ['language' => $language]), BookingSms::visitorMessage($booking),
        BookingSms::decisionMessage($booking, $user, 'confirmed', false), BookingSms::decisionMessage($booking, $user, 'rejected', true)];
    foreach ($texts as $text) {
        $stray = array_diff(mb_str_split($text), $gsmChars);
        check($stray === [], "$language SMS outside the GSM alphabet (".implode(' ', array_unique($stray))."): $text");
        check(!preg_match('/\b(Hi|thanks|confirmed|sorry)\b/', $text), "$language SMS still in English: $text");
    }
}
// A language without a catalogue (stored by hand, say) still gets a message: English.
check(str_starts_with(BookingSms::visitorMessage($english + ['language' => 'xx']), 'Hi Alex Martin, thanks'), 'Unknown language falls back to English');

// What a French booking actually queues: built when the booking is made and when it is decided.
putenv('BOOKING_EMAIL_ENABLED=1'); putenv('BOOKING_SMS_ENABLED=1'); putenv('FEEDBACK_EMAIL_ENABLED=0'); putenv('BOOKING_SITE_URL=https://visits.example.com');
$directory = sys_get_temp_dir().'/nyumba-visitor-messages-'.bin2hex(random_bytes(8));
$path = $directory.'/bookings.sqlite';
try {
    $ada = UserStore::open($path)->add(['name' => 'Ada Admin', 'email' => 'ada@example.test', 'phone' => '0711000002', 'role' => 'admin']);
    $store = new BookingStore($path);
    $db = new PDO('sqlite:'.$path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $input = ['fullName' => 'Vera Visitor', 'phone' => '0712345678', 'email' => 'vera@example.test', 'location' => 'galana', 'visitDate' => '2099-05-01', 'timeSlot' => '10:00', 'attendees' => '2', 'overnight' => false, 'arrivalDate' => null, 'departureDate' => null, 'overnightGuests' => null, 'organization' => null];
    $booking = $store->create($input, 'french', 'fr');
    (new BookingDecisions($db))->decide($booking['id'], $ada, 'confirmed', null, 'first', strtotime('2099-04-30T09:00:00Z'));
    $subjects = array_map(fn($row) => $row['kind'].': '.json_decode($row['payload'], true)['subject'], $db->query('SELECT kind, payload FROM booking_emails ORDER BY id')->fetchAll());
    $ref = $booking['reference'];
    check(in_array("visitor: Votre demande de visite à Galana Farm — $ref", $subjects, true), 'Queued received email is French');
    check(in_array("decision_request: Please confirm: visit to Galana Farm on Fri 1 May 2099 — $ref", $subjects, true), 'Queued staff email is English');
    check(in_array("decision_visitor: Votre visite à Galana Farm est confirmée — $ref", $subjects, true), 'Queued decision email is French');
    $sms = $db->query('SELECT audience, message FROM booking_sms ORDER BY id')->fetchAll();
    check(str_starts_with($sms[0]['message'], 'Bonjour Vera Visitor, merci') && str_contains($sms[1]['message'], 'books in French') && str_starts_with($sms[2]['message'], 'Bonjour Vera Visitor, votre visite'), 'Queued SMS: French for the visitor, English for staff');
} finally {
    unset($store, $db); foreach (glob($directory.'/*') ?: [] as $file) @unlink($file); @rmdir($directory);
}

echo "PASS visitor messages: booking language for visitors, English for staff\n";
