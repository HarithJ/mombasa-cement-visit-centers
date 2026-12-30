<?php
// The "Lunch" print in Your day: harvest coming straight to the plate. An onion, a maize cob and greens drop one
// after another onto a pencilled plate (the drawing style of the original print), settle, and steam. Loops.
?>
<svg class="lunch-scene" viewBox="0 0 300 200" role="img" aria-label="<?= t('day.scene.lunch') ?>">
    <rect width="300" height="200" fill="#f9f8f3"/>
    <g transform="translate(0 -20)">
    <!-- a little flag cloth under the plate -->
    <g transform="rotate(-6 150 150)"><rect x="40" y="130" width="220" height="10" fill="#000"/><rect x="40" y="140" width="220" height="3" fill="#fff"/><rect x="40" y="143" width="220" height="10" fill="#bb0000"/><rect x="40" y="153" width="220" height="3" fill="#fff"/><rect x="40" y="156" width="220" height="10" fill="#006600"/></g>
    <!-- pencil plate, fork and knife -->
    <g fill="none" stroke="#0a0a0a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="150" cy="140" rx="74" ry="26" fill="#fff"/>
        <ellipse cx="150" cy="138" rx="52" ry="16"/>
        <path d="M52 112v22M59 112v22M66 112v22M51 134c1 8 15 8 16 0M59 141v32"/>
        <path d="M244 110c12 9 13 26 3 35v30M244 110c-1 13-2 23 3 35"/>
    </g>
    <!-- the harvest, dropping in turn -->
    <g class="ls-item ls-onion"><g transform="translate(122 132)"><path d="M0-17c11 4 15 13 13 21-2 7-7 10-13 10s-11-3-13-10c-2-8 2-17 13-21Z" fill="#f2e8f0" stroke="#7a3d6b" stroke-width="2"/><path d="M0-17v-8M-2-25c-3-4-1-8 2-9" stroke="#3f7a2c" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-6-8c2 8 2 13 0 20M6-8c-2 8-2 13 0 20" stroke="#c28bb3" stroke-width="1.2" fill="none"/></g></g>
    <g class="ls-item ls-maize"><g transform="translate(158 130) rotate(-24)"><rect x="-26" y="-8" width="52" height="16" rx="8" fill="#f2b705" stroke="#b07f00" stroke-width="1.6"/><path d="M-18-7v14M-10-7v14M-2-7v14M6-7v14M14-7v14" stroke="#c99400" stroke-width="1.3"/><path d="M26 0c8-6 14-6 20-2-6 1-10 5-20 2Z" fill="#5aa03f"/><path d="M24 4c8 2 12 6 14 10-7-1-11-4-14-10Z" fill="#3f7a2c"/></g></g>
    <g class="ls-item ls-greens"><g transform="translate(184 134)"><path d="M-14 4c-4-12 6-22 18-20 2 12-6 20-18 20Z" fill="#2f8a3a" stroke="#1f5e27" stroke-width="1.4"/><path d="M-12 2c6-6 10-10 14-16" stroke="#9fd48a" stroke-width="1.2" fill="none"/><path d="M-2 6c2-12 14-18 24-12-4 10-14 14-24 12Z" fill="#4ea547" stroke="#1f5e27" stroke-width="1.4"/></g></g>
    <!-- steam once it has all landed -->
    <g class="ls-steam" fill="none" stroke="#0a0a0a" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M132 104c-5-7 5-10 0-17s3-10 0-15"/><path d="M152 100c-5-7 5-10 0-17s3-10 0-15"/><path d="M172 104c-5-7 5-10 0-17s3-10 0-15"/></g>
    </g>
    <!-- "Farm to fork" in a bold banner along the bottom, under a strip of the flag -->
    <rect y="160" width="300" height="2.6" fill="#000"/><rect y="162.6" width="300" height="1.2" fill="#fff"/><rect y="163.8" width="300" height="2.6" fill="#006600"/>
    <rect y="166.4" width="300" height="33.6" fill="#bb0000"/>
    <text x="150" y="191" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-size="21" font-weight="800" letter-spacing="3" fill="#fff">FARM TO FORK</text>
</svg>
