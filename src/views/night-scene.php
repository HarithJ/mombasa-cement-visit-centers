<?php
// The "Stars and a bonfire" print in Your day: an animated night on the farm. The stars twinkle, a shooting star
// crosses now and then, and the fire flickers and throws sparks (styles in assets/kenya.css). 3:2, like the photos.
$stars = '';
$seed = 7;
for ($i = 0; $i < 70; $i++) {
    $seed = ($seed * 16807) % 2147483647; $x = $seed % 300;
    $seed = ($seed * 16807) % 2147483647; $y = $seed % 120;
    $seed = ($seed * 16807) % 2147483647; $r = 0.4 + ($seed % 10) / 10;
    $stars .= '<circle class="ns-star" cx="'.$x.'" cy="'.$y.'" r="'.$r.'" style="--tw:'.(($i % 7) * 0.45).'s"/>';
}
?>
<svg class="night-scene" viewBox="0 0 300 200" role="img" aria-label="<?= t('day.scene.night') ?>">
    <defs>
        <linearGradient id="ns-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03040a"/><stop offset=".62" stop-color="#101631"/><stop offset=".86" stop-color="#3b1420"/><stop offset="1" stop-color="#6e1a1a"/></linearGradient>
        <linearGradient id="ns-way" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9c2ff" stop-opacity="0"/><stop offset=".5" stop-color="#d9d4ff" stop-opacity=".22"/><stop offset="1" stop-color="#c9c2ff" stop-opacity="0"/></linearGradient>
        <radialGradient id="ns-glow"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset=".45" stop-color="#ff6a1a" stop-opacity=".28"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="300" height="200" fill="url(#ns-sky)"/>
    <rect class="ns-way" x="-60" y="38" width="420" height="34" fill="url(#ns-way)" transform="rotate(-22 150 55)"/>
    <g fill="#fff"><?= $stars ?></g>
    <path class="ns-shoot" d="M238 22l-46 18" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
    <!-- the Southern Cross -->
    <g class="ns-cross" stroke="#ffffff66" stroke-width=".6"><path d="M62 18v30M52 31h22"/></g>
    <g fill="#fff"><circle cx="62" cy="18" r="1.5"/><circle cx="62" cy="48" r="1.8"/><circle cx="52" cy="31" r="1.3"/><circle cx="74" cy="31" r="1.4"/></g>
    <!-- land and acacias -->
    <path d="M0 158c50-6 98-4 150-8s106 2 150-2v52H0Z" fill="#07070a"/>
    <g fill="#07070a"><path d="M34 160v-32h2.4v32Z"/><ellipse cx="35" cy="126" rx="30" ry="6.2"/><path d="M270 156v-28h2.2v28Z"/><ellipse cx="271" cy="126" rx="23" ry="5.4"/><path d="M100 158v-18h1.6v18Z"/><ellipse cx="101" cy="139" rx="15" ry="3.4"/></g>
    <!-- the fire, its glow and the people round it -->
    <circle class="ns-fireglow" cx="186" cy="160" r="52" fill="url(#ns-glow)"/>
    <g fill="#07070a"><circle cx="156" cy="148" r="4.5"/><path d="M149 166c0-10 3-14 7-14s7 4 7 14Z"/><circle cx="218" cy="149" r="4.2"/><path d="M211 166c0-9 3-13 7-13s7 4 7 13Z"/><circle cx="204" cy="144" r="4"/><path d="M198 164c0-9 3-13 6-13s6 4 6 13Z"/></g>
    <path d="M172 168l28-6M173 162l28 6" stroke="#3a2214" stroke-width="3.4" stroke-linecap="round"/>
    <g class="ns-flames">
        <path d="M186 164c-10-6-9-18 0-28 1 8 9 10 6 18 5-3 5-8 3-11 7 7 5 18-9 21Z" fill="#bb0000"/>
        <path d="M186 164c-6-3-6-11 0-16 1 5 6 6 4 11 3-2 3-5 2-7 4 4 3 11-6 12Z" fill="#ff8a1a"/>
        <path d="M186 164c-3-2-3-6 0-9 1 3 3 3 2 6 2-1 2-3 1-4 2 3 1 6-3 7Z" fill="#ffd27a"/>
    </g>
    <g class="ns-sparks" fill="#ffc36b"><circle cx="184" cy="138" r="1"/><circle cx="190" cy="140" r=".8"/><circle cx="187" cy="136" r=".9"/><circle cx="182" cy="141" r=".7"/></g>
    <!-- a thin Kenyan-flag line along the ground -->
    <g><rect y="194" width="300" height="1.6" fill="#000"/><rect y="195.6" width="300" height=".8" fill="#fff"/><rect y="196.4" width="300" height="1.6" fill="#bb0000"/><rect y="198" width="300" height=".6" fill="#fff"/><rect y="198.6" width="300" height="1.4" fill="#006600"/></g>
</svg>
