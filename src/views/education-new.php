<?php
$x = fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$v = fn(string $file): string => '/assets/'.$file.'?v='.filemtime(__DIR__.'/../../public/assets/'.$file);
$photo = fn(string $n): string => '/assets/photos/galana/responsive/'.$n.'-1024.webp';
$levels = [
    'beginner' => ['Beginner', 'New to farming', 'Plain words and pictures. What to grow, when to plant, and what it costs.', '07-green-fields', '<path d="M60 104V74"/><path class="lv-leaf" d="M60 78c0-14 9-23 24-23 0 14-9 23-24 23ZM60 86c0-11-8-18-20-18 0 11 8 18 20 18Z"/>'],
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
    <meta name="description" content="Pick your level, pick your county, and see what to grow, when to plant, how to care for the soil and what it costs.">
    <meta name="theme-color" content="#0a0a0a">
    <link rel="icon" href="/assets/nyumba-group.svg" type="image/svg+xml">
    <?php foreach (['style.css', 'hero.css', 'sections.css', 'kenya.css', 'education.css', 'education-new.css'] as $css): ?><link rel="stylesheet" href="<?= $v($css) ?>">
    <?php endforeach ?>
    <script src="<?= $v('education-guides.js') ?>" defer></script>
    <script src="<?= $v('education-art.js') ?>" defer></script>
    <script src="<?= $v('education-new.js') ?>" defer></script>
</head>
<body class="edu" data-data="<?= $v('education-data.json') ?>">
<a class="skip-link" href="#level">Skip to the levels</a>
<header class="site-header" data-site-header>
    <div class="site-header-inner">
        <a class="khero-logo" href="/" aria-label="Nyumba Group, go to the homepage"><img src="/assets/nyumba-group.svg" alt="Nyumba Group" width="46" height="80"></a>
        <nav class="site-nav" aria-label="Primary"><a href="/#photos">Sneak peek</a><a href="/#day">Your day</a><a href="/#getting-there">Getting there</a><a href="/#questions">FAQs</a><a class="site-nav-edu" href="/education-new" aria-current="page">Education</a><a class="site-nav-cta" href="/#book">Plan a visit</a></nav>
    </div>
    <nav class="jump" aria-label="On this page" data-jump hidden><div><?php foreach (['map' => 'My county', 'compare' => 'Compare', 'year' => 'Farm year', 'cost' => 'Costs', 'soil' => 'Soil', 'care' => 'Stay safe', 'cold' => 'Cold rooms'] as $id => $label): ?><a href="#<?= $id ?>"><?= $label ?></a><?php endforeach ?></div></nav>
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
                    <p class="kmap-hint">Tap a region to see its top crops, or a county for its own.</p>
                    <div class="kmap-foot">
                        <div class="kzoom" role="group" aria-label="See a region's top crops"><?php foreach (['Kenya' => 'All Kenya', 'Central' => 'Central', 'Coast' => 'Coast', 'Eastern' => 'Eastern', 'Nairobi' => 'Nairobi', 'North Eastern' => 'North Eastern', 'Nyanza' => 'Nyanza', 'Rift Valley' => 'Rift Valley', 'Western' => 'Western'] as $key => $label): ?><button type="button" data-region="<?= $key ?>" aria-pressed="false"><?= $label ?></button><?php endforeach ?></div>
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
            <div class="sky"><p class="sky-read" data-sky-read aria-live="polite"></p><svg viewBox="0 0 940 260" preserveAspectRatio="none" data-sky aria-hidden="true"></svg><div class="sky-ends" data-sky-ends></div></div>
            <div class="duel">
                <div class="duel-heads"><label><span class="vh">First county</span><select data-duel="0"></select></label><b aria-hidden="true">vs</b><label><span class="vh">Second county</span><select data-duel="1"></select></label></div>
                <ul class="duel-rows" data-duel-rows></ul>
            </div>
            <div class="comp-more"><button type="button" class="pill-link" data-table-open aria-expanded="false">See it as a table</button><button type="button" class="pill-link" data-csv <?= $for('advanced') ?>>Download the data (CSV)</button></div>
            <div class="tbl" data-table hidden tabindex="0" role="region" aria-label="All counties, table"></div>
        </div>
    </section>

    <section class="year" id="year" aria-labelledby="year-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>One acre, month by month</p>
            <h2 class="section-title" id="year-title">Drag through the year.</h2>
            <p class="section-lead" data-year-lead></p>
            <div class="ypick" data-ypick><h3>What is growing?</h3><div class="plan-row" data-yplan></div><div class="crop-grid" role="group" aria-label="Choose a crop for the field" data-ycrops></div></div>
            <div class="yfield"><svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A field that grows as you drag" data-field></svg><div class="ystage"><b data-ystage></b><span data-ytext></span></div></div>
            <div class="slider"><label class="vh" for="yr">Months from planting</label><input type="range" id="yr" min="0" max="12" step="0.1" value="0" data-year><div class="ticks" data-ticks aria-hidden="true"></div></div>
            <ul class="lanes" data-lanes></ul>
            <p class="lane-key"><span class="ln-kg">growing</span><span class="ln-kh">harvest</span></p>
        </div>
    </section>

    <section class="cost" id="cost" aria-labelledby="cost-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Plan your money</p>
            <h2 class="section-title" id="cost-title">How much do I need?</h2>
            <div class="plan"><h3>What will you grow? <small>Under each crop: what you need to start one acre</small></h3><div class="plan-row" data-plan></div><div class="crop-grid" role="group" aria-label="Choose a crop" data-crops></div></div>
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
            <div class="crop-row" role="group" aria-label="Which crop is the soil for?" data-ph-crops></div>
            <div class="ph" data-ph>
                <div class="ph-top"><label for="ph">Drag to your soil’s pH</label><output data-ph-out></output></div>
                <div class="ph-band" data-ph-band aria-hidden="true"></div>
                <input type="range" id="ph" min="4" max="9" step="0.1" value="6.2" data-ph-in>
                <div class="ends" aria-hidden="true"><span>4 · sour</span><span>9 · chalky</span></div>
                <div data-ph-text aria-live="polite"></div>
            </div>
            <h3 class="sub">Six steps to living soil</h3>
            <p class="sub-l">Follow them in order, from two months before planting to the season after.</p>
            <ol class="how" data-steps></ol>
            <h3 class="sub">New crop every season</h3>
            <p class="sub-l">The dark part is plant food in the soil. Watch it go down and come back.</p>
            <div class="seg flip" role="group" aria-label="Compare"><button type="button" data-turn="good" aria-pressed="true">Change every season</button><button type="button" data-turn="same" aria-pressed="false">Maize every season</button></div>
            <ol class="turn" data-rot aria-live="polite"></ol><p class="turn-end" data-rot-end></p>
        </div>
    </section>

    <section class="care" id="care" aria-labelledby="care-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Stay safe</p>
            <h2 class="section-title" id="care-title">What harms your soil, and how to spot a fake.</h2>
            <div class="seg flip" role="group" aria-label="Show"><button type="button" data-flip="bad" aria-pressed="true">What harms it</button><button type="button" data-flip="good" aria-pressed="false">Do this instead</button></div>
            <ul class="harms" data-harms></ul>
            <div class="care-two">
                <div class="shelf"><h3>Off the shelf</h3><p>Withdrawn in Kenya. Don’t buy these.</p>
                    <ul data-shelf data-names="<?= $x(implode(',', ['Acephate', 'Chlorothalonil', 'Diquat', 'Diuron', 'Kasugamycin', 'Procymidone', 'Pymetrozine', 'Pyridalyl', 'Thiacloprid'])) ?>"></ul>
                    <details <?= $for('intermediate', 'advanced') ?>><summary>Limited use only</summary><p>Chlorpyrifos and dimethoate for termites only, 2,4-D amine not on coffee, abamectin and imidacloprid not in open fields.</p></details></div>
                <div class="fake"><h3>Is this bag real?</h3><p>Tap all five before you pay.</p><div class="fake-in"><div class="fake-bag" data-bag></div><div class="fake-tip" data-fake aria-live="polite"></div></div></div>
            </div>
        </div>
    </section>

    <section class="cool" id="cold" aria-labelledby="cool-title">
        <div class="edu-in">
            <p class="section-kicker"><span aria-hidden="true"></span>Solar cold rooms</p>
            <h2 class="section-title" id="cool-title">Save the food we already grow.</h2>
            <p class="section-lead">Three or four of every ten fruits and vegetables grown in Kenya are lost before anyone eats them. A small cold room that runs on sun and batteries keeps them fresh until the price is right.</p>
            <div class="cool-grid">
                <div class="crates"><div class="crates-top"><h3>100 crates leave the farm</h3><div class="seg seg-dark" role="group" aria-label="Storage"><button type="button" data-cool="no" aria-pressed="true">No cold room</button><button type="button" data-cool="yes" aria-pressed="false">With a cold room</button></div></div><div class="crate-grid" data-crates aria-hidden="true"></div><p data-crates-text aria-live="polite"></p><div class="kitbox" data-kit aria-live="polite"></div></div>
                <div class="cool-side" data-cool-side></div>
            </div>
        </div>
    </section>

    <section class="src" id="sources" aria-labelledby="src-title">
        <div class="edu-in">
            <h2 id="src-title">Where these numbers come from</h2>
            <details><summary>Sources, dates and limits</summary><div class="src-list">
                <p><b>Crops by county, 2020 to 2024.</b> <a href="https://www.knbs.or.ke/wp-content/uploads/2025/10/National-Agriculture-Production-Report-2025.pdf" rel="noopener">National Agriculture Production Report 2025</a>, Kenya National Bureau of Statistics, with coffee harvests and the land under sugarcane, sisal, wheat and barley from its <a href="https://www.knbs.or.ke/wp-content/uploads/2025/01/National-Agriculture-Production-Report-2024.pdf" rel="noopener">2024 report</a>. 2024 is provisional; where a crop has no 2024 figure we show its newest one. Tea is weighed as fresh leaf, coffee as dry beans and sugarcane as sugar made. Rice covers the main irrigation schemes. Tea land in Bungoma is counted with Trans Nzoia, and in Vihiga with Kakamega. Harvests that cannot be right are left out. The report has no county figures for fruit, vegetables or miraa. Value per kilo is the report’s 2024 farm value divided by its harvest.</p>
                <p><b>Rain, 2016 to 2025.</b> <a href="https://www.chc.ucsb.edu/data/chirps3" rel="noopener">CHIRPS v3</a>, University of California, Santa Barbara: satellite rainfall corrected with rain gauges, averaged over the whole county.</p>
                <p><b>Temperature and sunshine, 2001 to 2025.</b> <a href="https://power.larc.nasa.gov/" rel="noopener">NASA POWER</a>, up to five points in each county.</p>
                <p><b>Soil.</b> <a href="https://soilgrids.org/" rel="noopener">SoilGrids 2.0</a>, ISRIC World Soil Information: modelled, top 15 cm, averaged over the county. Your own field can be very different, so test it.</p>
                <p><b>Crop match.</b> County rain, temperature and soil pH set against the needs in <a href="https://github.com/OpenCLIM/ecocrop" rel="noopener">FAO EcoCrop</a>, with our own temperature limits for Kenya’s highlands and drier limits for green grams, sorghum and avocado. The lowest of the three decides. It is a guide, not a promise.</p>
                <p><b>Crop costs.</b> Our own budgets at 2026 fertiliser prices, kept close to published ones: maize from <a href="https://saccoreview.co.ke/maize-farmers-in-north-rift-sell-at-a-loss-as-imports-surge/" rel="noopener">Sacco Review, December 2026</a>; beans, green grams, cowpeas and pigeon peas from <a href="https://makueni.go.ke/sandbox/site/files/2023/10/Gross-margins-for-Field-crops-2023.pdf" rel="noopener">Makueni County, 2022</a>; onions from <a href="https://nation.africa/kenya/business/seeds-of-gold/returns-on-investment-in-onions-production-4240462" rel="noopener">Nation</a>; tomatoes from <a href="https://seedfarm.co.ke/2026/04/21/tomato-farming-guide-2026/" rel="noopener">Seedfarm</a> and <a href="https://farmerstrend.co.ke/crops/tomato-farming/tomato-farming-in-kenya-guide/" rel="noopener">Farmers Trend, 2026</a>; potatoes and cabbage from <a href="https://crazykanairofarming.com/cabbage-farming-kenya-profit-guide/" rel="noopener">Crazy Kanairo, 2026</a> and <a href="https://portal.mkulimabora.org/resource/43/potato-farming-cost-and-profit-estimate-per-acre-in-kenya" rel="noopener">Mkulima Bora</a>; kale from <a href="https://oleagronomyleaningcenter.blogspot.com/2023/08/how-much-money-do-kale-farmers-make-in.html" rel="noopener">Ole Agronomy, 2023</a>; avocado from <a href="https://www.beyondforest.org/post/hass-avocado-farming" rel="noopener">Beyond Forest</a>; wheat from <a href="https://www.standardmedia.co.ke/smart-harvest/article/2001558723/wheat-and-chaff-kenya-s-wheat-problem-goes-beyond-food" rel="noopener">The Standard</a>. Sugarcane, coffee and tea from Crazy Kanairo, 2026 (<a href="https://crazykanairofarming.com/sugarcane-farming-in-kenya-best-varieties/" rel="noopener">cane</a>, <a href="https://crazykanairofarming.com/coffee-farming-in-kenya-cost-yields-beginner-profit-guide/" rel="noopener">coffee</a>, <a href="https://crazykanairofarming.com/tea-farming-in-kenya-complete-guide/" rel="noopener">tea</a>); published costs for coffee and tea are far apart, so ours sit in between. For the other crops, KALRO, the state farm research body, gives costs for <a href="http://kalrotimps.com/timps/7" rel="noopener">finger millet</a>, <a href="http://kalrotimps.com/timps/42" rel="noopener">bananas</a>, <a href="http://kalrotimps.com/timps/34" rel="noopener">cotton</a> and <a href="http://kalrotimps.com/timps/36" rel="noopener">cashew</a>; pyrethrum from <a href="https://www.the-star.co.ke/counties/central/2025-10-28-pyrethrum-makes-a-comeback-provides-eco-friendly-pest-control-products" rel="noopener">The Star, 2025</a>; macadamia from <a href="https://www.beyondforest.org/post/macadamia-farming-in-kenya-profits-planting-guide-and-best-varieties-to-grow" rel="noopener">Beyond Forest</a>; mango trees from <a href="https://seedfarm.co.ke/2025/06/18/mango-cultivation-in-kenya-a-comprehensive-farmers-handbook/" rel="noopener">Seedfarm</a>; sweet potatoes and cassava from Huduma Global (<a href="https://hudumaglobal.com/blog/commercial-sweet-potato-farming-kenya-orange-flesh-guide" rel="noopener">sweet potatoes</a>, <a href="https://hudumaglobal.com/blog/commercial-cassava-farming-kenya-mm9627-kme-mariakani" rel="noopener">cassava</a>); coconut seedlings from <a href="https://standardmedia.co.ke/business/amp/smart-harvest/article/2001524333/kilifi-farmers-turn-to-hybrid-coconut-variety-to-boost-earnings" rel="noopener">The Standard</a>. We found no published cost for an acre of barley, coconut or sisal, so those three are our own estimates. Vegetable costs differ a lot from farm to farm.</p>
                <p><b>Harvests and prices in the calculator.</b> Grains, pulses and potatoes use the harvest of a well-kept farm that pays for good seed and fertiliser, a little less where the county suits the crop less: maize 18 bags, beans 6 and pigeon peas 8 (low end of figures from <a href="https://www.kalro.org/maize/maize-agronomy" rel="noopener">KALRO</a> and its <a href="https://keep.kalro.org/appfiles/media/vc_files/PIGEON-PEAS-1.pdf" rel="noopener">pigeon pea sheet</a>), green grams 6 (below <a href="https://keep.kalro.org/appfiles/media/vc_files/New_improved_market-preferred_green_gram_varieties.pdf" rel="noopener">KALRO’s range</a>), cowpeas 6 (our estimate) and potatoes 5 tonnes (between the average and the 8 tonnes in <a href="https://www.jica.go.jp/project/english/kenya/015/materials/c8h0vm0000f7o8cj-att/materials_25.pdf" rel="noopener">SHEP PLUS training notes</a>). Most farms harvest less. Prices are the 2024 farm value (maize: Eldoret price, December 2026; wheat: government price). Irrigation is our estimate. Vegetables use a careful harvest near the low end of published figures. Sugarcane uses the 2024 national average, 61 tonnes a hectare, and the 2026 minimum price reported for a tonne; coffee uses the 2024 average paid for fresh fruit and 3 kg a tree. Avocado uses the 2024 national harvest and farm value. Tea uses about 4,500 kg of leaf an acre, worked out from national tea output, and KSh 25 a kilo without the bonus. Tea, coffee and avocado are counted over 20 years at today’s prices, though plants can live longer. Yearly care is the first-year bill without ploughing and plants. Sugarcane is counted as one planting and two regrowths, <a href="https://agris.fao.org/search/en/records/6471c39e2a40512c710e2c9b" rel="noopener">as Kenya’s sugar research station advises</a>; the smaller second and third cuts are our estimate. Rice, barley, sweet potatoes, cassava, groundnuts, bananas, mangoes, macadamia and coconut use the national harvest from an acre in 2024, and their price is that year’s farm value divided by the harvest (rice: the Mwea scheme). Pyrethrum uses the 2024 average price and the middle of <a href="https://kalro.org/navcdp/docs/pyrethrum/SELECTING%20THE%20RIGHT%20PYRETHRUM%20VARIETIES%20OR%20CLONES%20FOR%20YOUR%20AREA%20%20Pamphlet%20%20A5.pdf" rel="noopener">KALRO’s yields</a>. Finger millet, cotton, sunflower and cashew use a well-kept farm, because the national average is far lower. Sisal uses a local price of about KSh 100 a kilo; exporters are paid about KSh 217. You can change every number.</p>
                <p><b>Changing soil pH.</b> Ideal ranges from FAO EcoCrop. Lime: trial rates of 2, 4 and 6 tonnes a hectare in western Kenya; about KSh 300 a bag, <a href="https://www.kenyanews.go.ke/?p=102285" rel="noopener">Kenya News Agency</a>. Matching a rate to your pH is our starting point, not a lab result. Sulphur: <a href="https://ohioline.osu.edu/factsheet/agf-507" rel="noopener">Ohio State University</a>, for soils that are not chalky.</p>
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
