<?php
$x = fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$v = fn(string $file): string => '/assets/'.$file.'?v='.filemtime(__DIR__.'/../../public/assets/'.$file);
$photo = fn(string $n): string => '/assets/photos/galana/responsive/'.$n.'-1024.webp';
$levels = [
    'beginner' => ['Beginner', 'New to farming', 'Plain words and pictures. What to grow, when to plant, where to sell.', '07-green-fields', '<path d="M60 104V74"/><path class="lv-leaf" d="M60 78c0-14 9-23 24-23 0 14-9 23-24 23ZM60 86c0-11-8-18-20-18 0 11 8 18 20 18Z"/>'],
    'intermediate' => ['Intermediate', 'I already grow something', 'Numbers you can plan with: yields, prices, soil care and costs.', '12-maize-fields', '<path d="M60 104V40"/><path class="lv-leaf" d="M60 90c-6-16-18-22-32-20 5 14 16 21 32 20ZM60 78c6-16 18-22 32-20-5 14-16 21-32 20ZM60 62c-5-13-14-18-26-17 4 12 13 18 26 17ZM60 52c5-13 14-18 26-17-4 12-13 18-26 17Z"/>'],
    'advanced' => ['Advanced', 'I run a farm or study farming', 'Five-year records, soil chemistry, crop matching and solar sizing.', '02-circular-fields-aerial', '<path d="M60 104V22"/><path class="lv-leaf" d="M60 94c-7-18-20-25-37-22 6 15 19 23 37 22ZM60 82c7-18 20-25 37-22-6 15-19 23-37 22ZM60 62c-6-15-17-20-31-18 5 13 16 19 31 18ZM60 52c6-15 17-20 31-18-5 13-16 19-31 18Z"/><path class="lv-cob" d="M66 72c10-2 15-10 14-21-10 2-15 10-14 21Z"/><path d="M60 22c-4-5-8-7-13-8M60 22c4-5 8-7 13-8M60 22v-12"/>'],
];
$arrow = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>';
$for = fn(string ...$l): string => 'data-for="'.implode(' ', $l).'"';
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Grow Kenya: farming in all 47 counties | Visit Galana Education</title>
    <meta name="description" content="Pick your level, pick your county, and see what to grow, when to plant, how to care for the soil, where to sell and what it costs.">
    <meta name="theme-color" content="#0a0a0a">
    <link rel="icon" href="/assets/nyumba-group.svg" type="image/svg+xml">
    <?php foreach (['style.css', 'hero.css', 'sections.css', 'kenya.css', 'education.css'] as $css): ?><link rel="stylesheet" href="<?= $v($css) ?>">
    <?php endforeach ?>
    <script src="<?= $v('education-guides.js') ?>" defer></script>
    <script src="<?= $v('education.js') ?>" defer></script>
</head>
<body class="edu" data-data="<?= $v('education-data.json') ?>">
<a class="skip-link" href="#level">Skip to the levels</a>
<header class="site-header" data-site-header>
    <div class="site-header-inner">
        <a class="edu-home" href="/"><img src="/assets/nyumba-group.svg" alt="" width="26" height="44"><span>Visit Galana</span></a>
        <nav class="site-nav" aria-label="Primary"><a href="/#photos">Sneak peek</a><a href="/#day">Your day</a><a href="/education" aria-current="page">Education</a><a class="site-nav-cta" href="/#book">Plan a visit</a></nav>
    </div>
</header>
<main>
    <section class="gate" id="level" aria-labelledby="gate-title">
        <div class="gate-head">
            <div>
                <p class="khero-kicker"><span class="kflag" aria-hidden="true"></span>Visit Galana · Education</p>
                <h1 id="gate-title">Grow <span class="k-red">Ken</span><span class="k-green">ya</span></h1>
            </div>
            <p class="gate-ask">How much do you know about farming? Pick one. You can change it any time.</p>
        </div>
        <div class="gate-panels" role="group" aria-label="Choose your level">
            <?php $n = 0; foreach ($levels as $key => [$name, $who, $text, $img, $plant]): $n++; ?>
            <button type="button" class="lv lv-<?= $key ?>" data-level-pick="<?= $key ?>" aria-pressed="false">
                <img src="<?= $photo($img) ?>" alt="" width="1024" height="681" <?= $n > 1 ? 'loading="lazy"' : 'fetchpriority="high"' ?>>
                <svg class="lv-plant" viewBox="0 0 120 110" aria-hidden="true"><path class="lv-soil" d="M18 104h84"/><?= $plant ?></svg>
                <span class="lv-body"><span class="lv-who"><?= $x($who) ?></span><strong><?= $x($name) ?></strong><span class="lv-text"><?= $x($text) ?></span><span class="lv-go">Start here <?= $arrow ?></span></span>
            </button>
            <?php endforeach ?>
        </div>
        <noscript><p class="gate-ask">This page needs JavaScript to show each county's details.</p></noscript>
    </section>

    <div class="edu-rest" data-rest hidden>
    <section class="kmap" id="map" aria-labelledby="map-title">
        <div class="edu-in">
            <div class="kmap-head">
                <div>
                    <p class="section-kicker"><span aria-hidden="true"></span>47 counties</p>
                    <h2 class="section-title" id="map-title">Touch your county.</h2>
                </div>
                <div class="kfind"><label for="county-find">Find a county</label><select id="county-find" data-find><option value="">Choose from the list</option><?php foreach ($counties as $c): ?><option value="<?= $x($c['id']) ?>"><?= $x($c['name']) ?></option><?php endforeach ?></select></div>
            </div>
            <div class="kmap-grid">
                <div class="kmap-left">
                    <div class="chips" role="group" aria-label="Colour the map by" data-metrics></div>
                    <div class="kmap-stage" data-stage>
                        <svg class="kmap-svg" viewBox="0 -40 830 1026" role="group" aria-label="Map of Kenya's 47 counties" data-map>
                            <text class="sea" x="735" y="880">Indian Ocean</text>
                            <g data-shapes><?php foreach ($counties as $c): ?><path id="c-<?= $x($c['id']) ?>" data-county="<?= $x($c['id']) ?>" tabindex="0" role="button" aria-label="<?= $x($c['name']) ?>" d="<?= $x($c['d']) ?>"/><?php endforeach ?></g>
                            <path class="kmap-ring" data-ring d=""/>
                            <g class="kmap-names" aria-hidden="true"><?php foreach ($counties as $c):
                                $sea = $c['id'] === 'mombasa'; $fs = $sea ? 14 : max(8.5, min(15, $c['fs'])); $cx = $sea ? $c['x'] + 14 : $c['x']; $cy = $sea ? $c['y'] + 12 : $c['y']; $w = count($c['w']); ?><text y="<?= $cy ?>" font-size="<?= $fs ?>" class="<?= $sea ? 'at-sea' : ($c['fs'] >= 17 && !in_array($c['id'], ['kisumu', 'homa-bay', 'embu', 'nyeri'], true) ? 'n-big' : 'n-small') ?>"><?php foreach ($c['w'] as $i => $word): ?><tspan x="<?= $cx ?>" dy="<?= $i ? '1.02' : round(.35 - ($w - 1) * .51, 2) ?>em"><?= $x($word) ?></tspan><?php endforeach ?></text><?php endforeach ?></g>
                        </svg>
                        <div class="kmap-tip" data-tip hidden></div>
                    </div>
                    <p class="kmap-hint">Small counties are close together. Tap West, Central or Coast to see their names.</p>
                    <div class="kmap-foot">
                        <div class="kzoom" role="group" aria-label="Zoom the map"><button type="button" data-zoom="all" aria-pressed="true">All Kenya</button><button type="button" data-zoom="west" aria-pressed="false">West</button><button type="button" data-zoom="central" aria-pressed="false">Central</button><button type="button" data-zoom="coast" aria-pressed="false">Coast</button></div>
                        <div class="klegend" data-legend></div>
                    </div>
                </div>
                <article class="cp" data-panel aria-live="polite" tabindex="-1"></article>
            </div>
        </div>
    </section>

    <section class="comp" id="compare" aria-labelledby="comp-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>All of Kenya in one place</p>
            <h2 class="section-title" id="comp-title">County against county.</h2>
            <div class="chips chips-light" role="group" aria-label="Compare by" data-metrics></div>
            <p class="comp-note" data-comp-note></p>
            <div class="bars" data-bars></div>
            <div class="comp-more"><button type="button" class="pill-link" data-bars-more aria-expanded="false">Show all 47</button><button type="button" class="pill-link" data-table-open aria-expanded="false">See it as a table</button><button type="button" class="pill-link" data-csv <?= $for('advanced') ?>>Download the data (CSV)</button></div>
            <div class="tbl" data-table hidden tabindex="0" role="region" aria-label="All counties, table"></div>
        </div>
    </section>

    <section class="year" id="year" aria-labelledby="year-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>One acre of maize</p>
            <h2 class="section-title" id="year-title">Drag through the year.</h2>
            <p class="section-lead" data-year-lead></p>
            <div class="yfield"><svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A field that grows as you drag" data-field></svg><div class="ystage"><b data-ystage></b><span data-ytext></span></div></div>
            <div class="slider"><label class="vh" for="yr">Months from planting</label><input type="range" id="yr" min="0" max="12" step="0.1" value="0" data-year><div class="ticks" data-ticks aria-hidden="true"></div></div>
            <dl class="ystats"><div><dt>Month</dt><dd data-y-month></dd></div><div><dt>Spent so far</dt><dd data-y-spent></dd></div><div><dt>Bags harvested</dt><dd data-y-bags></dd></div><div><dt>Worth</dt><dd data-y-worth></dd></div></dl>
        </div>
    </section>

    <section class="cost" id="cost" aria-labelledby="cost-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Plan your money</p>
            <h2 class="section-title" id="cost-title">How much do I need?</h2>
            <div class="cost-grid">
                <form class="cost-form" data-cost-form>
                    <fieldset class="seg"><legend>Do you have land?</legend><label><input type="radio" name="land" value="yes" checked><span>Yes, I have land</span></label><label><input type="radio" name="land" value="no"><span>No, I will rent</span></label></fieldset>
                    <fieldset class="seg"><legend>Fertiliser and seed</legend><label><input type="radio" name="sub" value="yes" checked><span>Government price</span></label><label><input type="radio" name="sub" value="no"><span>Shop price</span></label></fieldset>
                    <div class="acre">
                        <div class="acre-top"><label for="acres">Land size</label><output data-acres-out></output></div>
                        <input type="range" id="acres" min="0" max="1000" step="1" value="107" data-acres aria-describedby="acre-like">
                        <div class="ends" aria-hidden="true"><span>¼ acre</span><span>100,000 acres</span></div>
                        <div class="quick" role="group" aria-label="Quick sizes"><?php foreach (['0.25' => '¼', '0.5' => '½', '1' => '1', '5' => '5', '50' => '50', '1000' => '1,000', '100000' => '100,000'] as $a => $t): ?><button type="button" data-acre="<?= $a ?>"><?= $t ?></button><?php endforeach ?></div>
                        <p id="acre-like" data-acre-like></p>
                    </div>
                    <div class="budget"><label for="budget">Or start from your money. I have KSh</label><input id="budget" type="text" inputmode="numeric" autocomplete="off" placeholder="100,000" data-budget><p data-budget-out></p></div>
                    <div class="lines" data-lines <?= $for('intermediate', 'advanced') ?>></div>
                </form>
                <div class="bill" aria-live="polite" data-bill></div>
            </div>
        </div>
    </section>

    <section class="soil" id="soil" aria-labelledby="soil-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Healthy soil</p>
            <h2 class="section-title" id="soil-title">Feed the soil, and it feeds you.</h2>
            <div class="ph" data-ph>
                <div class="ph-top"><label for="ph">Drag your soil’s pH</label><output data-ph-out></output></div>
                <input type="range" id="ph" min="4" max="9" step="0.1" value="6.2" data-ph-in>
                <div class="ends" aria-hidden="true"><span>4 · very sour</span><span>6 to 7 · just right</span><span>9 · very chalky</span></div>
                <p data-ph-text></p>
            </div>
            <ol class="steps" data-steps></ol>
            <div class="rot">
                <div><h3>Rotate: never the same crop twice</h3><p>Tap a season. Changing crops starves pests, and beans put nitrogen back for the maize that follows.</p></div>
                <div class="rot-row" role="group" aria-label="Four-season rotation" data-rot></div>
                <p class="rot-text" data-rot-text aria-live="polite"></p>
            </div>
        </div>
    </section>

    <section class="care" id="care" aria-labelledby="care-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Stay safe</p>
            <h2 class="section-title" id="care-title">What harms your soil, and how to spot a fake.</h2>
            <div class="care-grid">
                <div class="care-card"><h3>Stop doing this</h3><ul class="nos">
                    <li><b>Burning stalks and leaves.</b> It burns away the food in your soil. Leave them on the ground.</li>
                    <li><b>Maize after maize after maize.</b> Pests build up and the soil gets tired.</li>
                    <li><b>Leaving soil bare.</b> Rain washes the best soil away. Keep it covered.</li>
                    <li><b>Digging and turning every season.</b> It breaks the soil and dries it out.</li>
                    <li <?= $for('intermediate', 'advanced') ?>><b>DAP every year on sour soil.</b> Ammonium fertilisers slowly make soil more acid. Test first, and lime if you need to.</li>
                    <li <?= $for('intermediate', 'advanced') ?>><b>Ploughing up and down a slope.</b> Work across it, along the contour.</li>
                </ul></div>
                <div class="care-card"><h3>Chemicals withdrawn in Kenya</h3><p>The Pest Control Products Board withdrew these in May 2025. If a shop offers one, don’t buy it.</p>
                    <ul class="tags"><?php foreach (['Acephate', 'Chlorothalonil', 'Diquat', 'Diuron', 'Kasugamycin', 'Procymidone', 'Pymetrozine', 'Pyridalyl', 'Thiacloprid'] as $c): ?><li><?= $c ?></li><?php endforeach ?></ul>
                    <p <?= $for('intermediate', 'advanced') ?>><b>Limited use, as reported in June 2025:</b> chlorpyrifos and dimethoate (termites only), 2,4-D amine (not on coffee), abamectin and imidacloprid (not in open fields).</p>
                    <p>Always read the label, wear gloves and a mask, and keep to the waiting days before harvest.</p></div>
                <div class="care-card care-fake"><h3>Is this fertiliser real?</h3><ol class="check" data-check>
                    <?php foreach ([['Buy from an NCPB depot or a licensed agro-dealer', 'Ask for a receipt every time.'], ['Look at the bag', 'Sealed, stitched once, with the maker, weight and N:P:K numbers printed clearly.'], ['Text the KEBS mark number', 'Send SM# and the number under the mark to 20023. The reply says if it is genuine.'], ['Look at the grains', 'DAP is hard, brown or black, and won’t crush under your nail. Stones, dust or sand are a bad sign.'], ['Still unsure? Test it', 'Eyes can be fooled. Only a laboratory can prove it. Keep a sample and the receipt, and tell KEBS.']] as $i => [$t, $d]): ?>
                    <li><label><input type="checkbox"><span class="tick" aria-hidden="true"></span><span><b><?= $x($t) ?></b><?= $x($d) ?></span></label></li><?php endforeach ?>
                </ol><p class="check-out" data-check-out aria-live="polite">Tick each one before you pay.</p></div>
            </div>
        </div>
    </section>

    <section class="cool" id="cold" aria-labelledby="cool-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Solar cold rooms</p>
            <h2 class="section-title" id="cool-title">Save the food we already grow.</h2>
            <p class="section-lead">Three or four of every ten fruits and vegetables grown in Kenya are lost before anyone eats them. A small cold room that runs on sun and batteries keeps them fresh until the price is right.</p>
            <div class="cool-grid">
                <div class="crates"><div class="crates-top"><h3>100 crates leave the farm</h3><div class="seg seg-dark" role="group" aria-label="Storage"><button type="button" data-cool="no" aria-pressed="true">No cold room</button><button type="button" data-cool="yes" aria-pressed="false">With a cold room</button></div></div><div class="crate-grid" data-crates aria-hidden="true"></div><p data-crates-text aria-live="polite"></p></div>
                <div class="cool-side" data-cool-side></div>
            </div>
        </div>
    </section>

    <section class="src" id="sources" aria-labelledby="src-title">
        <div class="edu-in">
            <h2 id="src-title">Where these numbers come from</h2>
            <details><summary>Sources, dates and limits</summary><div class="src-list">
                <p><b>Crops by county, 2020 to 2024.</b> <a href="https://www.knbs.or.ke/wp-content/uploads/2025/10/National-Agriculture-Production-Report-2025.pdf" rel="noopener">National Agriculture Production Report 2025</a>, Kenya National Bureau of Statistics. 2024 is provisional. Value per kilo is the report’s 2024 farm value divided by its harvest.</p>
                <p><b>Rain, 2016 to 2025.</b> <a href="https://www.chc.ucsb.edu/data/chirps3" rel="noopener">CHIRPS v3</a>, University of California, Santa Barbara: satellite rainfall corrected with rain gauges, averaged over the whole county.</p>
                <p><b>Temperature and sunshine, 2001 to 2025.</b> <a href="https://power.larc.nasa.gov/" rel="noopener">NASA POWER</a>, up to five points in each county.</p>
                <p><b>Soil.</b> <a href="https://soilgrids.org/" rel="noopener">SoilGrids 2.0</a>, ISRIC World Soil Information: modelled, top 15 cm, averaged over the county. Your own field can be very different, so test it.</p>
                <p><b>Crop match.</b> County rain, temperature and soil pH set against the needs in <a href="https://github.com/OpenCLIM/ecocrop" rel="noopener">FAO EcoCrop</a>, with our own temperature limits for Kenya’s highlands and drier limits for green grams, sorghum and avocado. The lowest of the three decides. It is a guide, not a promise.</p>
                <p><b>Maize prices, 2006 to November 2026.</b> <a href="https://data.humdata.org/dataset/wfp-food-prices-for-kenya" rel="noopener">World Food Programme</a>: middle wholesale price across the markets reported each month. Some months rest on one or two markets.</p>
                <p><b>Costs.</b> Farm budgets published in 2026, checked against <a href="https://saccoreview.co.ke/maize-farmers-in-north-rift-sell-at-a-loss-as-imports-surge/" rel="noopener">Sacco Review, 2 December 2026</a>: KSh 30,000 to 50,000 an acre, up to 70,000 on rented land. Subsidised fertiliser is KSh 2,000 a bag from September 2026. Spray cost is our estimate.</p>
                <p><b>Solar cold rooms.</b> <a href="https://tea.carbontrust.com/transformations/people/reducing-post-harvest-losses-for-smallholder-farmers-through-accessible-cold-storage" rel="noopener">Carbon Trust on SokoFresh</a>: a 5-tonne unit costs about US$30,000; losses of 30 to 40% fell to as low as 2%, by the company’s account. Panel and battery sizes are our estimate, scaled from a <a href="http://www.wbreda.org/wp-content/uploads/2023/01/Solar-Cold-storage-WBREDA-Vr1.pdf" rel="noopener">government specification</a>.</p>
                <p><b>Chemicals and fakes.</b> <a href="https://www.pcpb.go.ke/withdrawn-molecules/" rel="noopener">Pest Control Products Board</a>; <a href="https://hapakenya.com/2025/06/23/kenya-bans-77-harmful-pesticides-restricts-202-halts-imports-of-151-others-pending-assessment/" rel="noopener">HapaKenya, June 2025</a>; <a href="https://www.the-star.co.ke/news/realtime/2025-05-29-how-to-verify-genuine-products-in-kenyan-markets-kebs" rel="noopener">The Star on KEBS checks</a>.</p>
                <p><b>Lime and soil care.</b> <a href="https://ifdc.org/wp-content/uploads/2018/10/1.3.Anthony-Esilaba_KALRO-IFDC-MOAI-SOIL-ACIDITY-AND-LIMING-IN-KENYA-PRESENTATION-FINAL-AOE-121018.pdf" rel="noopener">KALRO and IFDC</a>; <a href="https://kenya.un.org/en/298354-barren-bountiful-how-kenyan-farmers-are-restoring-their-soils-and-reclaiming-their-harvests" rel="noopener">UN Kenya</a>. Planting steps are general guidance; your county agriculture office knows your area best.</p>
                <p><b>Map.</b> <a href="https://www.geoboundaries.org/" rel="noopener">geoBoundaries</a>, public domain.</p>
            </div></details>
        </div>
    </section>
    </div>
</main>
<div class="lvbar" data-lvbar hidden><span class="lvbar-label">Level</span><div role="group" aria-label="Change level"><?php foreach ($levels as $key => [$name]): ?><button type="button" data-level-pick="<?= $key ?>" aria-pressed="false"><?= $x($name) ?></button><?php endforeach ?></div></div>
<footer class="footer wrap">
    <div class="footer-top"><div class="footer-brand"><img src="/assets/nyumba-group.svg" alt="Nyumba Group" width="60" height="82"><div><strong>Visit Nyumba</strong><span>Places. People. Purpose.</span></div></div><div class="footer-links"><a href="/">Visit Galana</a><a href="/#book">Plan a visit</a><a href="/privacy">Privacy notice</a></div></div>
    <div class="footer-bottom"><span>© <?= date('Y') ?> Nyumba Group</span><span>Visit Galana · Education</span></div>
</footer>
</body>
</html>
