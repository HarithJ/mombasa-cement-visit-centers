<?php
declare(strict_types=1);
require_once __DIR__.'/PhoneNumber.php';
require_once __DIR__.'/Translator.php';
final class DayBooking {
    // Error messages are in the given site language.
    public static function validate(array $input, array $destinations, string $language = 'en'): array {
        $text = new Translator($language);
        $data = [];
        foreach (['fullName', 'organization', 'email', 'phone', 'location', 'visitDate', 'timeSlot', 'attendees', 'transportRequested', 'overnight'] as $key) $data[$key] = is_string($input[$key] ?? null) ? trim($input[$key]) : '';
        $errors = [];
        if ($data['fullName'] === '' || mb_strlen($data['fullName']) > 120 || preg_match('/[\x00-\x1F\x7F]/u', $data['fullName'])) $errors['fullName'] = $text->text('booking.error.full_name');
        if (mb_strlen($data['organization']) > 120 || preg_match('/[\x00-\x1F\x7F]/u', $data['organization'])) $errors['organization'] = $text->text('booking.error.organization');
        if ($data['email'] !== '' && (strlen($data['email']) > 254 || !filter_var($data['email'], FILTER_VALIDATE_EMAIL))) $errors['email'] = $text->text('booking.error.email');
        $phone = PhoneNumber::normalize($data['phone']);
        if ($phone === null) $errors['phone'] = $text->text('booking.error.phone');
        else $data['phone'] = $phone;
        if (!isset($destinations[$data['location']])) $errors['location'] = $text->text('booking.error.location');
        if (!in_array($data['timeSlot'], $destinations[$data['location']]['slots'] ?? [], true)) $errors['timeSlot'] = $text->text('booking.error.time_slot');
        $zone = new DateTimeZone('Africa/Nairobi');
        $date = preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $data['visitDate']) ? DateTimeImmutable::createFromFormat('!Y-m-d', $data['visitDate'], $zone) : false;
        $validDate = $date && $date->format('Y-m-d') === $data['visitDate'];
        if (!$validDate) $errors['visitDate'] = $text->text('booking.error.visit_date');
        elseif ($data['visitDate'] < (new DateTimeImmutable('now', $zone))->format('Y-m-d')) $errors['visitDate'] = $text->text('booking.error.past_date');
        if (!preg_match('/^[1-9][0-9]*$/D', $data['attendees']) || filter_var($data['attendees'], FILTER_VALIDATE_INT) === false) $errors['attendees'] = $text->text('booking.error.attendees');
        if (isset($input['transportRequested']) && (!is_string($input['transportRequested']) || !in_array($input['transportRequested'], ['', 'on'], true))) $errors['transportRequested'] = $text->text('booking.error.transport');
        $active = $data['location'] === 'galana' && $data['overnight'] !== '';
        if ($active) {
            if (!in_array($data['overnight'], ['on', '1'], true)) $errors['overnight'] = $text->text('booking.error.overnight');
            // Stays are always one night for the whole group, so these are derived rather than submitted.
            $data['arrivalDate'] = $validDate ? $data['visitDate'] : null;
            $data['departureDate'] = $validDate ? $date->modify('+1 day')->format('Y-m-d') : null;
            $data['overnightGuests'] = $validDate ? $data['attendees'] : null;
            $data['overnight'] = 'on';
        } else {
            $data['overnight'] = ''; $data['arrivalDate'] = null; $data['departureDate'] = null; $data['overnightGuests'] = null;
        }
        return [$data, $errors];
    }
}
