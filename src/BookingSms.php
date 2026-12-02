<?php
declare(strict_types=1);
require_once __DIR__.'/BookingEmail.php';
require_once __DIR__.'/PhoneNumber.php';
require_once __DIR__.'/UserStore.php';
require_once __DIR__.'/VisitScenario.php';
// Visitor SMS are written in the booking's language (as the emails, BookingEmail::visitorText); the staff SMS stays
// English and says the visitor's language when it isn't English.
final class BookingSms {
    public static function enabled(): bool { return getenv('BOOKING_SMS_ENABLED') === '1'; }

    private static function values(array $booking, Translator $t): array {
        $contacts = require __DIR__.'/../config/contacts.php';
        return [
            'name' => $booking['full_name'], 'destination' => $contacts[$booking['destination']]['name'],
            'date' => $t->date($booking['visit_date'], 'short'), 'time' => BookingEmail::time($booking, $t),
            'people' => $t->plural('count.people', (int)$booking['attendees']),
            'phone' => $booking['phone'], 'reference' => $booking['reference'],
        ];
    }
    public static function visitorMessage(array $booking): string {
        $t = BookingEmail::visitorText($booking);
        return $t->text('sms.received.'.VisitScenario::key($booking), self::values($booking, $t));
    }
    public static function adminMessage(array $booking): string {
        $language = $booking['language'] ?? 'en';
        $requests = (!empty($booking['transport_requested']) ? ', transport' : '').(!empty($booking['overnight']) ? ', overnight' : '')
            .($language === 'en' ? '' : ', books in '.SiteLanguage::englishName($language));
        $values = [];
        foreach (self::values($booking, new Translator('en')) + ['requests' => $requests] as $name => $value) $values['{'.$name.'}'] = $value;
        return strtr('New visit request: {name}, {destination}, {date} at {time}, {people}{requests}. Awaiting confirmation; see your email to accept or reject. Ref {reference}.', $values);
    }
    // The visitor's SMS, plus one to each of $admins (user rows) on the phone number on their account.
    public static function messagesFor(array $booking, array $admins): array {
        $messages = [['audience' => 'visitor', 'recipient' => PhoneNumber::normalize($booking['phone']) ?? $booking['phone'], 'message' => self::visitorMessage($booking)]];
        $message = self::adminMessage($booking);
        foreach (array_unique(array_column($admins, 'phone')) as $number) $messages[] = ['audience' => 'manager', 'recipient' => (string)$number, 'message' => $message];
        return $messages;
    }
    // The visitor's SMS after a decision. A rejection gives the decider's contact details, never the reason.
    // $changed: this reverses an earlier decision.
    public static function decisionMessage(array $booking, array $decider, string $decision, bool $changed): string {
        $t = BookingEmail::visitorText($booking);
        if ($decision === 'confirmed') return $t->text('sms.confirmed.'.VisitScenario::key($booking), self::values($booking, $t));
        return $t->text($changed ? 'sms.rejected_changed' : 'sms.rejected', self::values($booking, $t) + ['decider' => $decider['name'], 'decider_phone' => $decider['phone'], 'decider_email' => $decider['email']]);
    }
    public static function enqueueDecision(PDO $db, array $booking, array $decider, string $decision, bool $changed): void {
        if (!self::enabled()) return;
        $recipient = PhoneNumber::normalize($booking['phone']) ?? $booking['phone'];
        $routable = PhoneNumber::smsRoutable($recipient);
        $db->prepare("INSERT INTO booking_sms(booking_id,audience,recipient,message,status,last_error) VALUES (?,'decision',?,?,?,?)")
            ->execute([$booking['id'], $recipient, self::decisionMessage($booking, $decider, $decision, $changed), $routable ? 'pending' : 'review', $routable ? null : 'unroutable_recipient']);
    }
    public static function enqueue(PDO $db, array $booking): void {
        if (!self::enabled()) return;
        $query = $db->prepare('INSERT INTO booking_sms(booking_id,audience,recipient,message,status,last_error) VALUES (?,?,?,?,?,?)');
        foreach (self::messagesFor($booking, (new UserStore($db))->activeAdmins()) as $job) {
            $routable = PhoneNumber::smsRoutable($job['recipient']);
            $query->execute([$booking['id'], $job['audience'], $job['recipient'], $job['message'], $routable ? 'pending' : 'review', $routable ? null : 'unroutable_recipient']);
        }
    }
}
