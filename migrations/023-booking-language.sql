-- The site language a booking was made in, for the visitor's messages. Earlier bookings were all made in English.
ALTER TABLE bookings ADD COLUMN language TEXT NOT NULL DEFAULT 'en';
