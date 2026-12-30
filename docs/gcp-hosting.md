# GCP server

Provisioned on 2026-09-23 using gcloud.

| Setting | Value |
| --- | --- |
| Project | `corrugated-sheets-ltd` |
| VM | `visit-nyumba-web` |
| Zone | `africa-south1-a` (Johannesburg) |
| Machine | `e2-small`, 2 GB RAM, shared CPU |
| OS | Ubuntu 24.04 LTS |
| Disk | 30 GB balanced Persistent Disk |
| Static public IP | `34.35.66.16` (`visit-nyumba-ip`) |
| Network / subnet | `visit-nyumba` / `visit-nyumba-johannesburg` |

The server setup is in `ops/gcp/startup.sh`. It installs Nginx, PHP 8.3 FPM, SQLite, mbstring, curl, Certbot and unattended security upgrades. It configures a 1 GB swap file and a five-worker, on-demand PHP pool. PHP release `2fb0459` is deployed at `/srv/visit-nyumba/releases/2fb0459`, linked as `/srv/visit-nyumba/current`. No email credentials are installed.

## Access

OS Login is enabled. SSH is allowed only from Google's IAP range, not from the public Internet. Use an account with the required OS Login and IAP permissions:

```sh
gcloud compute ssh visit-nyumba-web --project=corrugated-sheets-ltd --zone=africa-south1-a --tunnel-through-iap
```

Only TCP 80/443 are publicly allowed. The VM has no service account. Secure Boot and deletion protection are enabled; deleting the VM does not automatically delete its disk. The project's default network was not modified.

## Storage and backups

- Application directory reserved at `/srv/visit-nyumba`.
- PHP environment points `BOOKING_DB` to `/var/lib/visit-nyumba/bookings.sqlite` and `BOOKING_SESSION_PATH` to `/var/lib/visit-nyumba/sessions`.
- `/usr/local/sbin/visit-nyumba-backup` uses SQLite's online backup command and verifies integrity. It runs daily at 03:15 Africa/Nairobi once a database exists. Local copies older than 14 days are removed.
- `visit-nyumba-daily` snapshots the disk daily starting in the 02:00 UTC hour, retaining snapshots for 14 days. Snapshots are stored in `africa-south1` and preserved under the policy if the source disk is deleted.
- Local database backups are on the same disk; disk snapshots provide the separate recovery copies. Restore testing with actual application data remains a deployment task.

## Domain and deployment

### 2026-12-23 Kenyan flag homepage live

Deployed `galana-only` commit `52292ce` as `/srv/visit-nyumba/releases/galana-only-52292ce`,
replacing `galana-only-4b41b56` (kept for rollback: point `current` back at it and reload PHP-FPM).
The homepage is the theme from apoorvchit-wq/visit-galana-kenya-theme; booking is now a form on the
page. No migrations. Archive: `public`, `src`, `config`, `migrations`, `bin`, `lang` (207 files).
Pre-deploy backup: `/var/backups/visit-nyumba/pre-deploy-52292ce-20261223T091412Z.sqlite`
(integrity ok, 36 bookings).

Checked before switching, on a private port with a throwaway database: all nine languages and every
asset. Checked after: all nine languages 200 with the form, film and analytics; 37 assets 200;
`?book=galana` opens at the form and browser validation works in English and Arabic; privacy and admin
login; both workers ran successfully; bookings unchanged. No test booking was made.

Since 2026-12-18 (logged on `galana-3d-kenyan-flag`), `jayram.org` redirects to `visitgalana.com`,
`BOOKING_SITE_URL` is `https://visitgalana.com`, and `preview.visitgalana.com` is a separate preview
with its own pool and database.

### 2026-12-10 second domain: visitgalana.com

`visitgalana.com` (GoDaddy DNS, nameservers `ns27`/`ns28.domaincontrol.com`)
now serves the same app as `jayram.org`. DNS: `@` and `stats` A records point to
`34.35.66.16`; `www` is a CNAME to `@`. GoDaddy's default parking A records
(`15.197.148.33`, `3.33.130.190`) had to be deleted; GoDaddy's anycast
nameservers near Let's Encrypt kept serving the old zone for roughly three
hours afterwards, so certificate issuance waited on that.

Nginx: `/etc/nginx/sites-available/visitgalana.com` (copy in
`ops/gcp/visitgalana.com.conf`). The app block is a copy of the `jayram.org`
443 block with its own certificate, so **a change to `jayram.org`'s server block
must be made in both files**. `www.visitgalana.com` redirects to the apex;
`stats.visitgalana.com` proxies the Umami dashboard like `stats.jayram.org`.
Let's Encrypt certificates `visitgalana.com` (apex + www) and
`stats.visitgalana.com` renew with the existing Certbot timer.

`BOOKING_SITE_URL` is still `https://jayram.org`, so canonical/hreflang tags
and email links point to `jayram.org` whichever domain a visitor uses. Both
domains report to the same Umami website.

### 2026-12-03 visitor analytics release and analytics server

Deployed `galana-only` commit `4b41b56` as
`/srv/visit-nyumba/releases/galana-only-4b41b56`, replacing
`galana-only-2129ebf`. Pre-deploy backup:
`/var/backups/visit-nyumba/pre-deploy-4b41b56-20261203T110311Z.sqlite`
(integrity ok). Migrations ran; PHP-FPM was reloaded. The pool file
`/etc/php/8.3/fpm/pool.d/zz-visit-nyumba-analytics.conf` sets
`UMAMI_WEBSITE_ID` (delete it, or empty it, and reload PHP-FPM to stop tracking).

Analytics run on a separate VM, `visit-nyumba-analytics` (e2-medium,
`africa-south1-a`, 10.20.0.3, no external IP, deletion protection, disk on the
`visit-nyumba-daily` snapshot policy). It runs Umami v3.5.1, built from source
in `/opt/umami/app` as the `umami` user (systemd unit `umami`, port 3000,
memory capped at 1.5 GB), and PostgreSQL 16 bound to localhost. Secrets are in
the root-only `/etc/umami/env`. `/usr/local/sbin/umami-backup` dumps the
database nightly at 03:30 to `/var/backups/umami` (kept 14 days). Outbound
traffic leaves through Cloud NAT `visit-nyumba-nat` on router
`visit-nyumba-router`. Firewall: `visit-nyumba-analytics-from-web` lets the web
VM reach port 3000; `visit-nyumba-analytics-iap-ssh` allows IAP on 22 and 3000.

On the web VM, nginx serves `jayram.org/insights/script.js` and
`/insights/api/send` from Umami (everything else under `/insights/` is 404),
passing the visitor IP as `X-Real-IP` (`CLIENT_IP_HEADER=x-real-ip`). The
dashboard is `https://stats.jayram.org` (`/etc/nginx/sites-available/stats.jayram.org`,
Let's Encrypt certificate). A browser that signs in to the admin gets the
`visit_staff` cookie and is no longer tracked. Umami drops headless-browser
visits as bots, so automated checks must use a normal user agent.

### 2026-12-02 site languages release

Deployed `galana-only` commit `2129ebf` (the `site-languages` work, merged) as
`/srv/visit-nyumba/releases/galana-only-2129ebf`, replacing
`galana-only-3bb4e33` (kept for rollback). The archive now also includes
`lang/` (the language catalogues); every future release archive MUST include
it alongside `public`, `src`, `config`, `migrations` and `bin` (176 files).
Database backed up first to
`/var/backups/visit-nyumba/pre-deploy-2129ebf-20261202T194804Z.sqlite`
(integrity `ok`, 32 bookings). Migration `023-booking-language.sql` was applied
with `bin/migrate.php` as `www-data` before the switch; all 32 earlier bookings
are `en`. PHP-FPM was reloaded. `BOOKING_SITE_URL` was already set in the pool,
so `hreflang` and canonical addresses are absolute. Every catalogue but English
is a machine draft awaiting native review. Checked live: `/`, `/fr/`, `/ar/`
(`dir="rtl"`) and `/zh/privacy` load, `/fr` and `/en/` redirect, `/xx/` and
`/fr/admin` are not found, `/admin` still redirects to sign-in, and `/ar/`
suggests Arabic in the film prompt.

### 2026-12-02 nine-language brand film release

Deployed `galana-only` commit `3bb4e33` as
`/srv/visit-nyumba/releases/galana-only-3bb4e33`, replacing
`galana-only-e264bf4` (kept for rollback). Database backed up first to
`/var/backups/visit-nyumba/pre-deploy-3bb4e33-20261202T122731Z.sqlite`
(integrity `ok`, 32 bookings). No migrations changed. PHP-FPM was reloaded.
The film now offers French, Spanish, German, Italian and Arabic as well (the
new dubs were uploaded to the bucket first), and pages that open the booking
dialog no longer show it. Checked live: all nine bucket URLs are listed and
reachable, `/?book=galana` has no film, `/admin` still redirects, and the
French dub played with sound.

### 2026-12-02 brand film retry fix

Deployed `galana-only` commit `e264bf4` as
`/srv/visit-nyumba/releases/galana-only-e264bf4`, replacing
`galana-only-64eb945` (kept for rollback). Database backed up first to
`/var/backups/visit-nyumba/pre-deploy-e264bf4-20261202T071203Z.sqlite`
(integrity `ok`, 32 bookings). No migrations changed. PHP-FPM was reloaded.
A film retry no longer brings the language choices back. Checked live: the new
script is served and `/admin` still redirects.

### 2026-12-02 brand film retry release

Deployed `galana-only` commit `64eb945` as
`/srv/visit-nyumba/releases/galana-only-64eb945` (same archive layout and
permissions as below), replacing `galana-only-d254c9e`, which remains for
rollback. Database backed up first to
`/var/backups/visit-nyumba/pre-deploy-64eb945-20261202T070226Z.sqlite`
(integrity `ok`, 32 bookings). No migrations changed. PHP-FPM was reloaded.

The release keeps the film's language choices up when the early download
fails and retries failed or stalled loads from a fresh URL; failures are
logged in the browser console as `[brand film] could not load`. Checked live:
the new script is served and the Chinese dub played with sound.

### 2026-12-02 dubbed brand film release

Deployed `galana-only` commit `d254c9e` as
`/srv/visit-nyumba/releases/galana-only-d254c9e` (git archive of `public`,
`src`, `config`, `migrations` and `bin`; 160 files, root:www-data, 750/640),
replacing `galana-only-c0de8cf`, which remains for rollback. Before switching,
the database was backed up to
`/var/backups/visit-nyumba/pre-deploy-d254c9e-20261202T064256Z.sqlite`
(integrity `ok`, 32 bookings). No migrations changed. PHP-FPM was reloaded.

The brand film is no longer on the server: its four dubs are served from the
public Cloud Storage bucket `visit-galana-media` (this project, `africa-south1`,
uniform access, `allUsers` object viewer), under `brand-video/`. See the README
for `bin/upload-brand-video.php`.

Post-deploy checks: homepage lists the four bucket film URLs, all local
CSS/JavaScript assets and the poster return 200, the old
`assets/video/brand-video.mp4` returns 404, `/admin` redirects to login, the
Kiswahili dub played with sound from the bucket in a browser, and Nginx and
PHP-FPM are active with no new error entries.

### 2026-10-23 homepage redesign release

Deployed `homepage-redesign` commit `9348c32` as
`/srv/visit-nyumba/releases/homepage-redesign-9348c32` (git archive of `public`,
`src`, `config`, `migrations` and `bin`), replacing `homepage-redesign-3b5496f`,
which remains for rollback. Before switching, the database was backed up to
`/var/backups/visit-nyumba/pre-deploy-9348c32-20261023T084152Z.sqlite`
(integrity `ok`; it holds the one school request deleted below).

Migration `015-drop-school-requests-and-donations.sql` dropped the school
request and M-Pesa tables; there were no donation records. Bookings were
unchanged (9) and `quick_check` returned `ok`. The school-request, donation and
M-Pesa routes now return 404; no cron job or timer referenced their removed
scripts. PHP-FPM was reloaded.

Post-deploy checks: homepage 200 with booking form/CSRF field, all three local
CSS/JavaScript assets 200, `/admin` redirects to login, Nginx and PHP-FPM
active with no error-level journal entries, and the email and SMS workers'
next scheduled runs succeeded. No test bookings were submitted.

### 2026-10-22 kernel reboot

Rebooted production at approximately 08:03 EAT to activate kernel
`7.0.0-1014-gcp` (previously `7.0.0-1011-gcp`). Confirmed a new boot ID,
systemd state `running`, no failed units and no pending reboot marker.
All services running before maintenance returned, including Nginx, PHP-FPM,
SSH, cron, time synchronization, Google agents and unattended upgrades.
The PHP security package remains `8.3.6-0ubuntu0.24.04.13`.

Email and SMS timers resumed; both workers completed their first post-boot
scheduled run at 08:03:50 EAT with exit status 0 and result `success`.
Certbot's timer and cron are active; the backup cron file and executable
remain present. Backup restore and external message delivery were not tested.

Post-boot HTTPS checks passed for the homepage, admin login, school request
and donation pages, all seven local CSS/JavaScript assets referenced by the
homepage, session cookie issuance, booking form/CSRF presence and the
unauthenticated admin redirect. SQLite read-only `quick_check` returned `ok`,
Nginx configuration validation passed, and the current boot's Nginx/PHP-FPM
error-level journals were empty. No test bookings or payments were submitted.

### 2026-10-22 PHP security update

Upgraded the nine installed PHP 8.3 runtime/extension packages from Ubuntu
`8.3.6-0ubuntu0.24.04.12` to `8.3.6-0ubuntu0.24.04.13`. The installed package
changelog explicitly records fixes for CVE-2026-109618 and CVE-2026-109619;
see [Ubuntu USN-8948-1](https://ubuntu.com/security/notices/USN-8948-1).
PHP-FPM was explicitly restarted at 07:34:44 EAT. PHP-FPM and Nginx were active,
the running FPM executable was not marked deleted, and no FPM journal errors
were reported after the restart.

Post-update checks passed: HTTPS homepage, admin login, school request and
donation pages returned 200 with expected content; booking form and CSRF field
were present; a session cookie was issued; unauthenticated `/admin` redirected
to login; three stylesheet requests returned 200. SQLite read-only
`PRAGMA quick_check` returned `ok`, required PHP modules were present, and
`nginx -t` passed. No real bookings, payments or notifications were created;
these were smoke checks, not a full transaction or compromise investigation.
The package manager also reported a pending kernel reboot, which was not
performed as part of this PHP update.

### 2026-09-24 update

Admin hash configuration correction: PHP-FPM interprets a literal leading `$` in a pool `env[]` value as an environment lookup, so a directly pasted bcrypt hash becomes empty in workers. The existing hash is stored root-only in `/etc/visit-nyumba-admin.env`, loaded by `/etc/systemd/system/php8.3-fpm.service.d/visit-nyumba-admin.conf`. The pool references it as `env[ADMIN_PASSWORD_HASH] = $ADMIN_PASSWORD_HASH`. The username stays in the pool. After changing the systemd environment file, restart PHP-FPM (a reload is insufficient to reload systemd environment). Never print the environment or the full FPM configuration dump in diagnostics: both may contain secrets.

Current release: `v3` commit `31409ac`, directory `/srv/visit-nyumba/releases/v3-31409ac`. Includes refined destination booking, route illustrations, and read-only admin views. All six SQL migrations are included; `006-admin-throttle.sql` adds login throttling storage. No extra pre-deployment backup was taken, as explicitly requested by the owner. Existing database and service credentials are preserved. The email timer is enabled (superseding the initial disabled-email notes below).

Admin username/password hash still require private PHP-FPM configuration; no default credentials were introduced. Admin, email, feedback, migration, contacts and overnight test suites passed; the known day-suite header-navigation assertion still fails. Earlier functional day-booking checks passed. Production rollout is checked for route/assets availability and schema integrity.

### V3-only release

Deployment correction: the initial archives omitted `migrations/`. `bin/migrate.php` misleadingly reported success with only `schema_migrations` present; the earlier integrity check did not verify application tables. The missing SQL migrations from `13099a0` were subsequently restored and applied. Every future release archive MUST include `migrations/` alongside `public`, `src`, `config` and CLI scripts. Verify all five migrations and the `bookings`, `booking_emails`, and feedback tables, not only SQLite integrity. The original `2fb0459` rollback directory also lacks migrations and must be repaired before reuse.

The `v3` branch at `13099a0` supersedes the initial deployment. Its core booking, schedule, notification, and feedback files match `design-preview` at `2fb0459`; differences are standalone routing and asset layout. The exact Git archive is deployed at `/srv/visit-nyumba/releases/v3-13099a0` via the `current` symlink. The previous release remains available for rollback. The database is shared and backed up before switching.

Nginx redirects `/v1`, `/v2`, `/v3` (including trailing slash and index.php variants) to `/`, preserving query strings and request methods with 308. Versioned feedback links similarly redirect to `/feedback`.

PHP email, feedback worker and migration tests, and browser overnight, contacts and feedback suites passed. Day booking functional checks passed, but the suite stops at its legacy assertion expecting no header navigation: standalone v3 intentionally includes navigation. Thus the full test runner does not pass; the remaining day-suite checks after that assertion were not executed. Production route and asset checks are performed after activation.

The user updated GoDaddy DNS for `jayram.org` to `34.35.66.16`, verified through Google's DNS-over-HTTPS resolver on 2026-09-23. Local DNS caches temporarily retained the old addresses. Nginx serves the PHP app over HTTPS using `ops/gcp/jayram.org.conf`, with HTTP redirected to HTTPS. The initial Let's Encrypt certificate expires 2026-12-22; Certbot scheduled renewal is enabled. The ACME account was registered without a contact email. No `www` hostname has been requested or configured.

Only `public/` is served. Migrations and the initial SQLite backup passed integrity checks. PHP source lint and local email/feedback worker regression checks passed. Email and feedback invitations remain disabled pending private Resend configuration and worker scheduling. No production test bookings were inserted. Full booking acceptance and backup restore testing remain operational follow-ups. The deployed PHP application saves bookings; the separate static preview build does not.

Billing is active for the VM, disk, public IP and snapshot storage. Budget alerts and application uptime monitoring are not configured by this server setup.
