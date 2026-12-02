# Visit Galana

PHP-rendered visitor booking website for Galana Farm, the only destination it offers (see [ADR 0001](docs/adr/0001-galana-farm-only.md)). The UI uses a bold outdoor-explorer identity: panoramic photography, oversized typography, deep green and tangerine, a featured Galana Farm story and a trip-planning form. Day bookings use real SQLite persistence. Galana visits can include a one-night overnight request made with a single checkbox. Hosting is not selected.

## Run locally

Requires PHP with PDO SQLite, mbstring and sessions. No Composer dependencies.

```sh
php bin/migrate.php
php -S 127.0.0.1:8080 -t public
```

Open http://127.0.0.1:8080. Serve only `public/`, never the repository root. Migrations are repeatable and preserve existing records; they also run on first storage access.

## Staff accounts

Staff accounts live in the `users` table (migration `019-users.sql`). Manage them on the server with `php bin/users.php list|add|edit|deactivate|reactivate`; run it with no arguments for usage. Users are never deleted, only deactivated, and the last active admin can't be deactivated or changed to team. New accounts get a random password that is never shown; `add --no-welcome` creates an account without emailing the person.

## Private configuration and storage

- Default database: `var/bookings.sqlite`, outside the public document root. `BOOKING_DB` overrides it with a private absolute path.
- `BOOKING_SESSION_PATH` optionally selects a private PHP session directory. Otherwise PHP's configured session storage is used.
- `config/destinations.php` contains the Galana Farm schedule. `BOOKING_SCHEDULE` optionally selects another private PHP config file with the same structure.
- Times and visit-date validation use Africa/Nairobi; creation timestamps use UTC. Galana Farm slots are provisional and require operational review before launch.
- Production requires HTTPS, persistent writable private storage, restricted permissions and appropriate backups. Do not expose database files, sessions, logs or backups through the web server.

## Booking behavior

Visits collect name, email address, phone, date/time and positive integer attendee count including the contact. A visit can include an overnight request: a single “Stay overnight at Galana Farm” checkbox. A stay is always one night for the whole group, so the server derives arrival (the visit date), departure (the next day) and staying guests (the attendee count) and ignores any submitted values. Confirmations, emails, SMS, admin details and feedback show only that an overnight stay was requested, never stay dates or a staying-guest count. Unchecked requests discard all overnight fields; bookings for any place other than Galana Farm are refused. A valid visitor email address is required. A new booking is a request: it is pending ("Awaiting confirmation") until a staff user confirms or rejects it, either with the Accept/Reject buttons in their email or from the admin panel. The first decision settles it; an admin-panel user can later change confirmed to rejected or back, but a booking never returns to pending. Decisions are allowed until 23:59 Africa/Nairobi on the visit date. Optional Resend emails and Africa's Talking SMS tell the visitor their request was received and later whether it was confirmed; see [Resend setup](docs/resend.md). Successful transactional writes are followed by an on-screen "Request received" summary, hard-to-guess reference and masked phone. Registration does not imply a capacity check or accommodation allocation. CSRF/session submission tokens and redirect-after-success prevent accidental replay duplicates. Errors preserve correctable input; failed writes do not display confirmation. Day and overnight booking/confirmation work without JavaScript. Overnight requests do not allocate rooms or guarantee accommodation.

Phone policy: 7–15 digits, optional leading +, spaces, parentheses and hyphens. Ten-digit Kenyan 01/07 numbers normalize to +254; twelve-digit 254 numbers receive +. Other numbers retain supplied +, or digits only without guessing their country.

## Content and interaction

Supplied photos are optimized copies, with unchanged originals: fifteen Galana Farm images. To change photos, edit `config/photo-manifest.json` (source file in `galana/`, plus a numbered `asset` name) and run `bin/build-photos.py` (needs Pillow); adding or deleting a file in `galana/` alone changes nothing on the site. Photographs cycle every five seconds, with a pause/resume control and progress rings around the gallery buttons. Destination photographs have no numbered badges. Opening a photo launches a gallery with thumbnails, previous/next buttons and arrow-key navigation. Reduced motion disables automatic cycling. Manrope uses the bundled SIL Open Font License across headings and interface text. Final contact details and operational copy remain owner handoff items; official Nyumba links are used rather than invented contact details.

## Site text

The homepage and booking dialog take their visible text from a catalogue per site language: `lang/{code}.php`, a plain PHP array of short keys (such as `booking.submit`) mapped to text, read through `src/Translator.php`. English (`lang/en.php`) is the source; its header comment explains the key, placeholder, plural, markup and date conventions. A key missing from another language shows the English text. Text kept in configuration (route illustration and photo alt text) holds one value per language, `['en' => ..., 'fr' => ...]`, with the same English fallback. The browser scripts get their text from the page's `#site-text` JSON, so they hold no visitor wording of their own. `php tests/translation.test.php` fails when any language catalogue lacks a key English has, or uses a placeholder English doesn't, and when an offered language lacks a route illustration or photo description in config.

The address decides the language: English is unprefixed (`/`, `/privacy`), every other language sits under its code (`/fr/`, `/fr/privacy`), and nothing looks at the browser's language. A language is offered when it is in `config/brand-video.php` and has a `lang/{code}.php` catalogue, so today that is English, Kiswahili, French, Spanish, German, Italian, Arabic, Hindi and Chinese (every catalogue but English is a draft awaiting a native speaker's review; `lang/sw.php`, `es`, `de` and `it` mark the booking, safety and message text to review first). `src/SiteLanguage.php` reads the prefix in `public/index.php` and builds "this page in language X" addresses. `/fr` redirects permanently to `/fr/`, and `/en/...` to the unprefixed address, keeping the query string; a prefix that is not an offered language is "page not found". Staff pages (`/admin`, sign-in, `/decide`) have no prefix, so `/fr/admin` and `/fr/decide` are not found. The homepage declares its `lang`, translates its title and description, and lists every offered language as an `hreflang` alternate (with `x-default` English) plus a canonical address in its own language. They are absolute when `BOOKING_SITE_URL` is set and root-relative (`/fr/`) otherwise, which search engines may ignore, so production must set `BOOKING_SITE_URL` for them to work. Asset URLs are absolute (`/assets/...`) so prefixed pages load them. No nginx change is needed: `/fr/...` is not a file, so it falls through to `index.php`. `node tests/languages.test.mjs` covers the addresses and a French booking end to end. The privacy notice is translated too (`/fr/privacy`), with its own `lang`, `hreflang` alternates, canonical address and header language menu, and every visitor page links to the notice in its own language; its `privacy.*` keys are legal text, so each translation carries a native-review marker (see `lang/en.php`) which `tests/translation.test.php` requires. `node tests/privacy.test.mjs` covers the notice in both languages. The feedback form follows its address too: `/fr/feedback?token=...` is French (form, errors, thank-you, and a header language menu that keeps the private token; its canonical and `hreflang` addresses are the bare `/feedback`, never the token), and an unprefixed link, including every link sent before languages, opens in English.

A booking keeps its booking language: the site language of the address its form was posted to (`/fr/` books in French), set by the server and never taken from a posted field. Migration `023-booking-language.sql` adds `bookings.language`; earlier bookings read as English. On `/fr/` the form's errors, time slots, dates and confirmation are French, dates built from the catalogue's month and weekday names rather than PHP's `intl`. Staff see each booking's language, by its English name, in the admin list, the booking page and the CSV export. `node tests/booking-language.test.mjs` covers this.

The visitor's booking emails and SMS (request received, confirmed, declined) are written in the booking language when they are queued, including the email frame's sign-off and its `lang`; their text is the `message.*`, `email.*` and `sms.*` keys of the catalogue. Messages already queued keep the language they were built in. Staff emails and SMS stay English and, for a booking not in English, name its language ("They booked in French…", a "Language" detail, "books in French" in the SMS). Arabic, Hindi and Chinese SMS go out as Unicode, 70 characters in one part or 67 a part once split (against 160/153), so their wording is kept short; `php tests/visitor-messages.test.php` covers this and caps the parts each of those messages may take (2 for a day visit in all three; Hindi takes 3 once transport or an overnight stay is named; declines take 3 in Arabic and Hindi, 2 in Chinese). The next-morning feedback invitation is written in the booking language too and links to the form under that language's address (`/fr/feedback?token=...`); its text is the `feedback.*` keys. `php tests/feedback-language.test.php` and `node tests/feedback-language.test.mjs` cover the invitation, the French form and old unprefixed links.

A language menu in the homepage header (`src/views/language-menu.php`) lists every offered language in its own words, as plain links to the same page and query string in that language, with the current one marked. It is a `<details>` disclosure, so it works without JavaScript; `public/assets/language-menu.js` also remembers the choice as the brand film's language, makes the destination page skip the film, and closes the menu on Escape or a click elsewhere. `node tests/language-menu.test.mjs` covers it, including without JavaScript and at phone width.

Arabic pages declare `dir="rtl"` (`SiteLanguage::direction()`), and the homepage and privacy notice then read right to left: the stylesheets use logical sides (`inset-inline-start`, `margin-inline-end`, `border-inline-start` and so on, never `left`/`right`), so the layout flips by itself, and the few things with no logical form (the hero pillars' clip and offset, the card's edge pattern, the select arrow, the hero shade) have `[dir=rtl]` rules at the end of `travel.css`. Arrow icons point the way the page reads; photographs, logos and the "Visit Galana" title (marked `lang="en" dir="ltr"`) are never mirrored. Arabic, Hindi and Chinese text uses the visitor's own system fonts, listed per script under `:lang()` in `travel.css`, so no extra font is downloaded; those scripts also drop the headings' tight letter-spacing. Arabic visitor emails declare `dir="rtl"` too, with their detail labels on the right (email clients ignore logical CSS, so `EmailTemplate` picks the physical side). `node tests/rtl.test.mjs` checks the right-to-left layout, phone-width overflow and that those letters always have a font.

## Development-only browser tests

```sh
npm install
npx playwright install chromium
npm run test:bookings
```

`npm run test:overnight` runs the Galana suite; `npm run test:ui` runs both day and overnight suites. Tests start an isolated PHP server with temporary SQLite/session storage and remove their own generated data afterward. Database inspection is used only for the agreed persistence assertions, not through a public retrieval endpoint. Screenshots are written to ignored `test-results/`. `UI_BROWSER_PATH` can select an existing Chromium executable. `PLAYWRIGHT_MODULE_PATH` can select an installed Playwright module.

Tickets 02 and 03 are complete; ten day and nine overnight browser groups pass. Requirement evidence is in `docs/day-booking-review.md` and `docs/overnight-booking-review.md`. This is not production deployment approval; broader release hardening remains ticket 04.

## Retired destinations

Sahajanand Special School and Kibarani Feeding center are no longer offered, and the interest-registration form that served them has been removed. Their earlier bookings and interest registrations stay in the database: admin lists those bookings as “Retired destination”, and migration `018-galana-only.sql` parks any of their messages still waiting to send. See [ADR 0001](docs/adr/0001-galana-farm-only.md).

## Booking location maps

An expandable illustrated route sits directly above Book my visit. It uses owner-approved static artwork, with descriptive alternative text and a link to open the full image. The schematic illustrations are not to scale. Google Maps directions remain available through the existing external link; no map iframe or third-party map request is loaded. The illustrations also work without JavaScript. `config/route-illustrations.php` maps Galana Farm to its local asset, and `config/locations.php` retains the owner-supplied directions link.

## Booking emails

Resend destination notifications are available in the PHP backend. See [configuration, worker setup and delivery monitoring](docs/resend.md). Sending is disabled by default and is not available in the GitHub Pages preview.

## Post-visit feedback

Optional next-morning feedback invitations and private forms are available for day and Galana overnight bookings, regardless of attendance. See [feedback configuration and operations](docs/feedback.md). Sending is disabled by default.

Visitors can optionally request company-arranged transport with the unchecked booking checkbox. The saved choice appears in confirmations, admin details, and booking emails. Transport is subject to availability and requires team confirmation; this does not trigger SMS. Existing bookings default to transport not requested.

Optional Africa’s Talking booking SMS confirms visits to the visitor and alerts destination managers through a durable queue and scheduled worker. Sending is disabled by default. See [configuration, recovery, and mocked tests](docs/africas-talking.md).

### Booking notification routing

Staff recipients come from the active users in the `users` table (see [Staff accounts](#staff-accounts)); `config/contacts.php` is only used for the public contact details shown to visitors.

- New booking: the visitor gets a "request received" email (if they gave an email) and SMS. Every active user gets their own email with personal Accept and Reject links, and every active admin gets an SMS on the phone number on their account.
- Decision: the visitor gets a confirmed or declined email and SMS (a decline names the deciding user as the contact and never gives the reason). Every other active user gets an email saying who decided what, with the reason for a rejection.
- Feedback invitations are scheduled only for confirmed visits; rejecting a visit cancels one still waiting to send.

The existing email/SMS enablement flags still apply.

## Brand film

Every page load opens with the brand film, dubbed into English, Kiswahili, French, Spanish, German, Italian, Arabic, Hindi and Chinese. The films are served from the public Google Cloud Storage bucket `visit-galana-media` (project `corrugated-sheets-ltd`, region `africa-south1`, readable by anyone), not from our server; only the poster (`public/assets/video/brand-video-poster.webp`) is ours. The film plays in a window over the dimmed page with no close or pause controls; a thin line along the bottom shows progress. It first asks the visitor to choose a language, with each language named in its own words. It suggests the language of the page being viewed (French on `/fr/`), and starts downloading that dub straight away; only the first English page in a browser tab suggests the language chosen last time in this browser, else the first of the browser's languages that has a dub. Clicking a language plays that dub with sound (the click lets browsers allow sound). Every visitor watches it to the end on every page load, including after a reload; when it ends it fades away to reveal the page. The prompt is also the main language switch: if the chosen language differs from the page's and the site is offered in it, the browser goes to the same page and query string in that language when the film ends (or closes early), and that page skips the film. The skip is a one-time flag in `sessionStorage` (per tab, holding the address it is for, cleared as soon as `brand-intro.js` reads it in `<head>`, before the page paints), never a URL parameter, so a reload or a shared link plays the film again; the header language menu sets the same flag. Without storage the film simply plays once more. Pages that open the booking dialog skip it (the confirmation after a booking, a form returned with errors, and `/?book=` links), so it never locks the page behind the dialog. A speaker icon button in the corner mutes and unmutes it. If a browser still refuses to play, the choices come back for another tap. A download that fails before the visitor chooses leaves the choices up, and the click downloads the film afresh. After the click, a failed load, or 10 seconds without progress, is retried with a fresh URL (`?retry=1`, then `?retry=2`, which skips any broken cached copy) from where the film stopped. It closes early only if it still fails after that or makes no progress for 20 seconds; there is no copy on our server to fall back to. Each failure is logged to the browser console as `[brand film] could not load` with the browser's reason. Visitors without JavaScript never see it. `BRAND_INTRO_ENABLED=0` turns it off; the browser tests set this, apart from `tests/brand-intro.test.mjs`, which sets `BRAND_VIDEO_BASE_URL` to a fake address so it never depends on Google.

The masters live in `brand-video/`, and `config/brand-video.php` lists the languages, their masters and the current `version`. `php bin/upload-brand-video.php` encodes each master (`ffmpeg -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart`) and uploads it as `brand-video/brand-video-{code}-{version}.mp4` with `Cache-Control: public, max-age=31536000, immutable`; it needs `ffmpeg` and `gcloud` signed in with write access to the bucket, and `--dry-run` prints the commands. Browsers keep each film for a year, so the script never replaces a file already in the bucket. To add a language, add it to `config/brand-video.php`, run the script (it skips the dubs already uploaded), then deploy. After changing a master, bump `version`, run the script, then deploy.
