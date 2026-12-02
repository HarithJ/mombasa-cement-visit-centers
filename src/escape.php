<?php
declare(strict_types=1);
// The one HTML escape for pages, staff views and emails: any value written into markup or an attribute.
function e(mixed $value): string { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
