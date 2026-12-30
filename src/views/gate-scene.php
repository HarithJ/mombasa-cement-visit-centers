<?php
// The "Arrive" print in Your day: the farm gate under a Galana Farm signboard carrying the Nyumba Agri logo. When the
// step comes into view (or on hover) the gates swing open onto the road to the fields. Styles in assets/kenya.css.
?>
<svg class="gate-scene" viewBox="0 0 300 200" role="img" aria-label="<?= t('day.scene.gate') ?>">
    <defs>
        <linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc3ec"/><stop offset=".7" stop-color="#e9f1f4"/><stop offset="1" stop-color="#ffe3b8"/></linearGradient>
        <linearGradient id="gs-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b65a32"/><stop offset="1" stop-color="#8a3c1e"/></linearGradient>
    </defs>
    <rect width="300" height="200" fill="url(#gs-sky)"/>
    <circle cx="238" cy="52" r="14" fill="#fff6d8"/>
    <g fill="#fff" opacity=".9"><ellipse cx="62" cy="34" rx="26" ry="8"/><ellipse cx="80" cy="30" rx="16" ry="8"/><ellipse cx="196" cy="24" rx="20" ry="6"/></g>
    <!-- land: red earth, green pivot circles on the horizon, the road running in -->
    <rect y="112" width="300" height="88" fill="url(#gs-earth)"/>
    <ellipse cx="62" cy="118" rx="56" ry="5" fill="#2f8a3a"/><ellipse cx="236" cy="117" rx="60" ry="5.5" fill="#3a9a40"/>
    <path d="M140 112h20l46 88H94Z" fill="#d9a36c"/>
    <g fill="#33421d"><path d="M26 114v-14h1.6v14Z"/><ellipse cx="27" cy="99" rx="13" ry="3.2"/><path d="M276 114v-12h1.4v12Z"/><ellipse cx="277" cy="101" rx="11" ry="2.8"/></g>
    <!-- posts and the signboard -->
    <rect x="70" y="58" width="12" height="122" rx="2" fill="#6b4a2e"/><rect x="218" y="58" width="12" height="122" rx="2" fill="#6b4a2e"/>
    <!-- the signboard: the Nyumba Agri logo large on its own white disc, then the farm's name -->
    <rect x="40" y="18" width="220" height="76" rx="7" fill="#fff" stroke="#0a0a0a" stroke-width="3"/>
    <defs><clipPath id="gs-logo-clip"><rect x="49" y="26" width="92" height="60" rx="9"/></clipPath></defs>
    <rect x="47.5" y="24.5" width="95" height="63" rx="10" fill="#fff" stroke="#006600" stroke-width="3"/>
    <image href="/assets/nyumba-agri.svg" x="49" y="10" width="92" height="92" clip-path="url(#gs-logo-clip)"/>
    <text x="151" y="61" font-family="Manrope,system-ui,sans-serif" font-weight="800" font-size="16" fill="#0a0a0a" textLength="101" lengthAdjust="spacingAndGlyphs">GALANA FARM</text>
    <text x="152" y="77" font-family="Manrope,system-ui,sans-serif" font-weight="700" font-size="7.5" letter-spacing="1.2" fill="#bb0000">KARIBU · WELCOME</text>
    <g><rect x="40" y="94" width="220" height="2.6" fill="#000"/><rect x="40" y="96.6" width="220" height="1.1" fill="#fff"/><rect x="40" y="97.7" width="220" height="2.6" fill="#bb0000"/><rect x="40" y="100.3" width="220" height="1.1" fill="#fff"/><rect x="40" y="101.4" width="220" height="2.6" fill="#006600"/></g>
    <!-- the two gates, hinged on the posts -->
    <g class="gs-gate gs-left"><rect x="82" y="118" width="68" height="56" fill="none" stroke="#2b2b2b" stroke-width="3"/><path d="M82 132h68M82 146h68M82 160h68M96 118v56M110 118v56M124 118v56M138 118v56M82 174L150 118" stroke="#2b2b2b" stroke-width="1.6"/></g>
    <g class="gs-gate gs-right"><rect x="150" y="118" width="68" height="56" fill="none" stroke="#2b2b2b" stroke-width="3"/><path d="M150 132h68M150 146h68M150 160h68M164 118v56M178 118v56M192 118v56M206 118v56M218 174L150 118" stroke="#2b2b2b" stroke-width="1.6"/></g>
</svg>
