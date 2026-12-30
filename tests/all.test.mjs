import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
const checks = [
 ['php','tests/translation.test.php'],
 ['php','tests/site-language.test.php'],
 [process.execPath,'tests/photos.test.mjs'],
 [process.execPath,'tests/languages.test.mjs'],
 [process.execPath,'tests/booking-language.test.mjs'],
 [process.execPath,'tests/language-menu.test.mjs'],
 [process.execPath,'tests/privacy.test.mjs'],
 [process.execPath,'tests/rtl.test.mjs'],
 [process.execPath,'tests/brand-intro.test.mjs'],
 [process.execPath,'tests/analytics.test.mjs'],
 [process.execPath,'tests/admin.test.mjs'],
 [process.execPath,'tests/admin-decisions.test.mjs'],
 ['php','tests/email.test.php'],
 ['php','tests/email-dispatch.test.php'],
 ['php','tests/email-design.test.php'],
 ['php','tests/visitor-messages.test.php'],
 ['php','tests/approval-requests.test.php'],
 ['php','tests/decisions.test.php'],
 [process.execPath,'tests/decide.test.mjs'],
 ['php','tests/transport.test.php'],
 ['php','tests/organization.test.php'],
 [process.execPath,'tests/organization.test.mjs'],
 [process.execPath,'tests/transport.test.mjs'],
 ['php','tests/sms.test.php'],
 ['php','tests/booking-sms.test.php'],
 ['php','tests/feedback-worker.test.php'],
 ['php','tests/feedback-migration.test.php'],
 ['php','tests/galana-only.test.php'],
 ['php','tests/education.test.php'],
 ['php','tests/users.test.php'],
 [process.execPath,'tests/users.test.mjs'],
 ['php','tests/sign-in.test.php'],
 [process.execPath,'tests/sign-in.test.mjs'],
 [process.execPath,'tests/bookings.test.mjs'],
 [process.execPath,'tests/overnight.test.mjs'],
 [process.execPath,'tests/contacts.test.mjs'],
 [process.execPath,'tests/versions.test.mjs'],
 [process.execPath,'tests/feedback.test.mjs'],
 ['php','tests/feedback-language.test.php'],
 [process.execPath,'tests/feedback-language.test.mjs'],
 [process.execPath,'tests/preview.test.mjs'],
];
let failures=0;
for(const [command,file] of checks) {
 if(!existsSync(file)) continue;
 console.log(`\nRunning ${file}`);
 const result=spawnSync(command,[file],{stdio:'inherit',env:process.env});
 if(result.status!==0) failures++;
}
if(failures) {console.error(`${failures} test suite(s) failed.`);process.exit(1);}
console.log('All available test suites passed.');
