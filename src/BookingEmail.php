<?php
declare(strict_types=1);
require_once __DIR__.'/EmailTemplate.php';
require_once __DIR__.'/PhoneNumber.php';
require_once __DIR__.'/SiteLanguage.php';
require_once __DIR__.'/Translator.php';
require_once __DIR__.'/VisitScenario.php';
// The emails sent when a visit is requested: the visitor's "request received" and each user's "please confirm".
// Visitor emails are written in the booking's language (bookings made before languages existed have none: English);
// staff emails stay English and name the visitor's language when it isn't English.
final class BookingEmail {
    public static function configured(): bool { return getenv('BOOKING_EMAIL_ENABLED') === '1'; }

    public static function visitorPayload(array $booking): array {
        $t = self::visitorText($booking);
        $facts = self::facts($booking, $t);
        $ref = ['reference' => $booking['reference']];
        $content = [
            'language' => $t->language,
            'title' => $t->text('email.received.title'), 'eyebrow' => $t->text('email.received.eyebrow'), 'preheader' => $facts['preheader'],
            'paragraphs' => array_values(array_filter([
                $t->text('message.greeting', ['name' => $booking['full_name']]),
                $t->text('email.received.intro', ['visit' => $facts['visit']]),
                $facts['scenario'] === 'day' ? null : $t->text('email.received.'.$facts['scenario']),
            ])),
            'details' => $facts['details'] + [$t->text('message.detail.status') => $t->text('message.status.awaiting')],
            'notes' => [$t->text('email.received.note')],
            'contacts' => $facts['team']['people'], 'contactHeading' => $t->text('message.contact_heading'),
            'footer' => $t->text('message.keep_reference', $ref),
        ];
        return self::payload([$booking['email']], $t->text('email.received.subject', ['place' => $facts['place']] + $ref), $content);
    }

    // One user's copy of the new-booking email, with their own Accept and Reject links.
    public static function requestPayload(array $booking, array $user, string $acceptUrl, string $rejectUrl): array {
        $facts = self::facts($booking, new Translator('en'));
        $scenarioLines = [
            'day' => 'No transport or overnight stay was requested.',
            'day_transport' => "They've asked for company transport.",
            'overnight' => "They've asked to stay overnight.",
            'overnight_transport' => "They've asked for company transport and to stay overnight.",
        ];
        $content = [
            'title' => 'A new visit to confirm.', 'eyebrow' => 'Needs a decision', 'preheader' => $facts['preheader'],
            'paragraphs' => [
                'Hi '.EmailTemplate::firstName($user['name']).',',
                $booking['full_name'].' has asked to visit '.$facts['place'].' on '.$facts['date'].' at '.$facts['time'].' for a total of '.$facts['people'].'.',
                $scenarioLines[$facts['scenario']],
                ...self::languageLine($booking),
                'Please accept or reject the visit. The first person to decide settles it, and everyone else is told.',
            ],
            'details' => self::visitorDetails($booking, $facts),
            'notes' => ["These buttons are personal to you; please don't forward this email. They work until 23:59 on ".$facts['date'].'. You can also decide from the admin panel.'],
            'actions' => [
                ['label' => 'Accept visit', 'url' => $acceptUrl],
                ['label' => 'Reject visit', 'url' => $rejectUrl],
                ['label' => 'Call the visitor', 'url' => 'tel:'.PhoneNumber::tel($booking['phone']), 'secondary' => true],
            ],
            'footer' => 'Please keep your booking reference: '.$booking['reference'],
        ];
        return self::payload([$user['email']], 'Please confirm: visit to '.$facts['place'].' on '.$facts['date'].' — '.$booking['reference'], $content);
    }

    // The visitor's email after a decision. A rejection names the decider as the contact and never gives the reason.
    // $changed: the booking was decided before, so this reverses an earlier decision.
    public static function decisionVisitorPayload(array $booking, array $decider, string $decision, bool $changed): array {
        $t = self::visitorText($booking);
        $facts = self::facts($booking, $t);
        $ref = ['reference' => $booking['reference']];
        $visit = ['visit' => $facts['visit']];
        $greeting = $t->text('message.greeting', ['name' => $booking['full_name']]);
        $status = $t->text('message.detail.status');
        if ($decision === 'confirmed') {
            $details = $facts['details'];
            if (!empty($booking['transport_requested'])) $details[$t->text('message.detail.transport')] = $t->text('message.value.confirmed');
            if (!empty($booking['overnight'])) $details[$t->text('message.detail.overnight')] = $t->text('message.value.confirmed');
            $content = [
                'language' => $t->language,
                'title' => $t->text('email.confirmed.title'), 'eyebrow' => $t->text('email.confirmed.eyebrow'), 'preheader' => $facts['preheader'],
                'paragraphs' => [$greeting, $t->text($changed ? 'email.confirmed.intro_changed' : 'email.confirmed.intro', $visit), $t->text('email.confirmed.'.$facts['scenario'])],
                'details' => $details + [$status => $t->text('message.status.confirmed')], 'notes' => [],
                'contacts' => $facts['team']['people'], 'contactHeading' => $t->text('message.contact_heading'),
                'footer' => $t->text('message.keep_reference', $ref),
            ];
            return self::payload([$booking['email']], $t->text('email.confirmed.subject', ['place' => $facts['place']] + $ref), $content);
        }
        $content = [
            'language' => $t->language,
            'title' => $t->text($changed ? 'email.rejected.title_changed' : 'email.rejected.title'), 'eyebrow' => $t->text('email.rejected.eyebrow'), 'preheader' => $facts['preheader'],
            'paragraphs' => [$greeting, $t->text($changed ? 'email.rejected.intro_changed' : 'email.rejected.intro', $visit), $t->text('email.rejected.contact', ['name' => $decider['name']])],
            'contacts' => [['name' => $decider['name'], 'phone' => $decider['phone'], 'tel' => PhoneNumber::tel($decider['phone']), 'email' => $decider['email']]],
            'contactsFirst' => true,
            'details' => [
                $t->text('message.detail.reference') => $booking['reference'], $t->text('message.detail.visit_date') => $facts['date'],
                $t->text('message.detail.time') => $facts['time'], $t->text('message.detail.attendees') => (string)$booking['attendees'],
                $status => $t->text('message.status.not_confirmed'),
            ], 'notes' => [],
            'footer' => $t->text('message.quote_reference', $ref),
        ];
        return self::payload([$booking['email']], $t->text($changed ? 'email.rejected.subject_changed' : 'email.rejected.subject', ['place' => $facts['place']] + $ref), $content);
    }

    // One other user's "who decided what" email: no buttons, just a link to the booking in the admin panel.
    public static function decisionTeamPayload(array $booking, array $recipient, array $decider, string $decision, ?string $reason, bool $changed, string $adminUrl): array {
        $facts = self::facts($booking, new Translator('en'));
        $who = $decider['name']; $visitor = $booking['full_name'];
        $confirmed = $decision === 'confirmed';
        $visit = $visitor."'s visit to ".$facts['place'].' on '.$facts['date'].' at '.$facts['time'].' ('.$facts['people'].')';
        $first = $changed ? "$who changed $visit from ".($confirmed ? 'rejected to confirmed' : 'confirmed to rejected').'.' : "$who ".($confirmed ? 'confirmed' : 'rejected')." $visit.";
        $by = ($changed ? 'Changed' : ($confirmed ? 'Confirmed' : 'Rejected')).' by '.$who;
        $content = [
            'title' => $by.'.', 'eyebrow' => $confirmed ? 'Visit confirmed' : 'Visit rejected', 'preheader' => $facts['preheader'],
            'paragraphs' => [$first.' '.($confirmed ? "$visitor has been told by email and SMS. No action needed." : "The visitor has been asked to contact $who.")],
            'details' => self::visitorDetails($booking, $facts),
            'notes' => $confirmed ? [] : ['Reason: '.$reason],
            'actions' => [['label' => 'View in admin panel', 'url' => $adminUrl, 'secondary' => true]],
            'footer' => 'Please keep your booking reference: '.$booking['reference'],
        ];
        return self::payload([$recipient['email']], $by.': visit on '.$facts['date'].' — '.$booking['reference'], $content);
    }

    // The visitor's text in the booking's language. A stored language with no catalogue reads as English.
    public static function visitorText(array $booking): Translator {
        $language = $booking['language'] ?? 'en';
        return new Translator(in_array($language, SiteLanguage::offered(), true) ? $language : 'en');
    }

    // The visit's place, date, time and detail rows, worded by $t: the booking's language for the visitor,
    // English for staff.
    private static function facts(array $booking, Translator $t): array {
        $contacts = require __DIR__.'/../config/contacts.php';
        $team = $contacts[$booking['destination']];
        $date = EmailTemplate::date($booking['visit_date'], $t->language);
        $time = self::time($booking, $t);
        $requested = fn(bool $asked) => $t->text($asked ? 'message.value.requested' : 'message.value.not_requested');
        $details = [
            $t->text('message.detail.reference') => $booking['reference'], $t->text('message.detail.destination') => $team['name'],
            $t->text('message.detail.visit_date') => $date, $t->text('message.detail.time') => $time,
            $t->text('message.detail.attendees') => (string)$booking['attendees'], $t->text('message.detail.transport') => $requested(!empty($booking['transport_requested'])),
        ];
        if ($booking['overnight']) $details[$t->text('message.detail.overnight')] = $requested(true);
        return [
            'team' => $team, 'place' => $team['name'], 'date' => $date, 'time' => $time, 'details' => $details,
            'visit' => $t->text('message.visit', ['place' => $team['name'], 'date' => $date, 'time' => $time]),
            'people' => $t->plural('count.people', (int)$booking['attendees']),
            'scenario' => VisitScenario::key($booking),
            'preheader' => $team['name'].' · '.$date.' · '.$time.' · '.$booking['reference'],
        ];
    }

    // The booked time with its time zone ("9:00 am EAT"), shared with the SMS.
    public static function time(array $booking, Translator $t): string {
        return $t->text('message.time', ['time' => $t->time(substr($booking['booked_time'], 0, 5))]);
    }

    // Staff emails say when the visitor booked in another language, since everything we send them is in it.
    private static function languageLine(array $booking): array {
        $language = $booking['language'] ?? 'en';
        if ($language === 'en') return [];
        $name = SiteLanguage::englishName($language);
        return ["They booked in $name, so the emails and SMS we send them are in $name."];
    }

    // The visit details plus who the visitor is and how to reach them, for the team's emails.
    private static function visitorDetails(array $booking, array $facts): array {
        $language = $booking['language'] ?? 'en';
        return $facts['details'] + ($language === 'en' ? [] : ['Language' => SiteLanguage::englishName($language)]) + ['Visitor' => $booking['full_name'], 'Organization' => ($booking['organization'] ?? '') ?: 'Not provided', 'Phone' => $booking['phone'], 'Email' => $booking['email'] ?: 'Not provided'];
    }

    private static function payload(array $to, string $subject, array $content): array {
        return ['to' => $to, 'subject' => $subject, 'text' => EmailTemplate::text($content), 'html' => EmailTemplate::html($content)];
    }
}
