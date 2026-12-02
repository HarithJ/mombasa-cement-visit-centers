<?php
declare(strict_types=1);
require_once __DIR__.'/BookingEmail.php';
// The next-morning invitation, written in the booking's language (English when it has none or isn't offered).
final class FeedbackEmail {
    public static function payload(array $booking, string $link): array {
        $t = BookingEmail::visitorText($booking);
        $contacts = require __DIR__.'/../config/contacts.php';
        $destination = $contacts[$booking['destination']]['name'];
        $place = ['place' => $destination];
        $date = EmailTemplate::date($booking['visit_date'], $t->language);
        $content = [
            'language' => $t->language,
            'eyebrow' => $t->text('feedback.email.eyebrow'), 'title' => $t->text('feedback.email.title'),
            'preheader' => $t->text('feedback.email.preheader', $place),
            'paragraphs' => [$t->text('message.greeting', ['name' => $booking['full_name']]), $t->text('feedback.email.intro', $place), $t->text('feedback.email.ask')],
            'details' => [$t->text('message.detail.destination') => $destination, $t->text('message.detail.visit_date') => $booking['overnight'] ? $t->text('feedback.overnight_date', ['date' => $date]) : $date],
            'notes' => [$t->text('feedback.email.not_attended')],
            'action' => ['label' => $t->text('feedback.email.action'), 'url' => $link],
            'footer' => $t->text('feedback.email.footer'),
        ];
        return ['to' => [$booking['email']], 'subject' => $t->text('feedback.email.subject', $place), 'text' => EmailTemplate::text($content), 'html' => EmailTemplate::html($content)];
    }
}
