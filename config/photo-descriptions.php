<?php
declare(strict_types=1);
// Photo alt text, one value per site language. English is built from each photo's description slug in
// photo-manifest.json; other languages translate the slug in $translations (language => slug => text, DRAFT
// translations like the catalogues in lang/). tests/translation.test.php fails when an offered language lacks a
// photo's text. "Galana Farm" is a brand name and stays as it is.
$translations = [
    'sw' => [
        'green-fields' => 'Mashamba ya kijani', 'crop-rows' => 'Mistari ya mazao', 'cultivated-fields' => 'Mashamba yaliyolimwa',
        'maize-fields' => 'Mashamba ya mahindi', 'farm-sprayer' => 'Mashine ya kunyunyizia shambani', 'tractor' => 'Trekta',
        'irrigation-at-dusk' => 'Umwagiliaji wakati wa machweo', 'tractor-in-field' => 'Trekta shambani', 'farmland-aerial' => 'Mashamba kutoka angani',
        'field-irrigation' => 'Umwagiliaji shambani', 'harvesting-aerial' => 'Mavuno kutoka angani', 'irrigated-plots' => 'Vishamba vinavyomwagiliwa',
        'sunset' => 'Machweo', 'tractor-shed' => 'Banda la matrekta', 'irrigation-pumps' => 'Pampu za umwagiliaji',
        'circular-fields-aerial' => 'Mashamba ya duara kutoka angani', 'irrigation-at-sunset' => 'Umwagiliaji wakati wa jua kutua', 'onion-flower' => 'Ua la kitunguu',
    ],
    'fr' => [
        'green-fields' => 'Champs verts', 'crop-rows' => 'Rangs de cultures', 'cultivated-fields' => 'Champs cultivés',
        'maize-fields' => 'Champs de maïs', 'farm-sprayer' => 'Pulvérisateur agricole', 'tractor' => 'Tracteur',
        'irrigation-at-dusk' => 'Irrigation au crépuscule', 'tractor-in-field' => 'Tracteur dans un champ', 'farmland-aerial' => 'Vue aérienne des terres agricoles',
        'field-irrigation' => 'Irrigation d’un champ', 'harvesting-aerial' => 'Vue aérienne de la récolte', 'irrigated-plots' => 'Parcelles irriguées',
        'sunset' => 'Coucher de soleil', 'tractor-shed' => 'Hangar à tracteurs', 'irrigation-pumps' => 'Pompes d’irrigation',
        'circular-fields-aerial' => 'Vue aérienne de champs circulaires', 'irrigation-at-sunset' => 'Irrigation au coucher du soleil', 'onion-flower' => 'Fleur d’oignon',
    ],
    'es' => [
        'green-fields' => 'Campos verdes', 'crop-rows' => 'Hileras de cultivo', 'cultivated-fields' => 'Campos cultivados',
        'maize-fields' => 'Campos de maíz', 'farm-sprayer' => 'Pulverizador agrícola', 'tractor' => 'Tractor',
        'irrigation-at-dusk' => 'Riego al atardecer', 'tractor-in-field' => 'Tractor en el campo', 'farmland-aerial' => 'Vista aérea de tierras de cultivo',
        'field-irrigation' => 'Riego de un campo', 'harvesting-aerial' => 'Vista aérea de la cosecha', 'irrigated-plots' => 'Parcelas de regadío',
        'sunset' => 'Puesta de sol', 'tractor-shed' => 'Cobertizo de tractores', 'irrigation-pumps' => 'Bombas de riego',
        'circular-fields-aerial' => 'Campos circulares desde el aire', 'irrigation-at-sunset' => 'Riego al atardecer', 'onion-flower' => 'Flor de cebolla',
    ],
    'de' => [
        'green-fields' => 'Grüne Felder', 'crop-rows' => 'Pflanzenreihen', 'cultivated-fields' => 'Bestellte Felder',
        'maize-fields' => 'Maisfelder', 'farm-sprayer' => 'Feldspritze', 'tractor' => 'Traktor',
        'irrigation-at-dusk' => 'Bewässerung in der Abenddämmerung', 'tractor-in-field' => 'Traktor auf dem Feld', 'farmland-aerial' => 'Ackerland aus der Luft',
        'field-irrigation' => 'Feldbewässerung', 'harvesting-aerial' => 'Ernte aus der Luft', 'irrigated-plots' => 'Bewässerte Parzellen',
        'sunset' => 'Sonnenuntergang', 'tractor-shed' => 'Traktorschuppen', 'irrigation-pumps' => 'Bewässerungspumpen',
        'circular-fields-aerial' => 'Kreisfelder aus der Luft', 'irrigation-at-sunset' => 'Bewässerung bei Sonnenuntergang', 'onion-flower' => 'Zwiebelblüte',
    ],
    'it' => [
        'green-fields' => 'Campi verdi', 'crop-rows' => 'Filari di colture', 'cultivated-fields' => 'Campi coltivati',
        'maize-fields' => 'Campi di mais', 'farm-sprayer' => 'Irroratrice agricola', 'tractor' => 'Trattore',
        'irrigation-at-dusk' => 'Irrigazione al tramonto', 'tractor-in-field' => 'Trattore nel campo', 'farmland-aerial' => "Terreni agricoli dall'alto",
        'field-irrigation' => 'Irrigazione dei campi', 'harvesting-aerial' => "Raccolto dall'alto", 'irrigated-plots' => 'Appezzamenti irrigati',
        'sunset' => 'Tramonto', 'tractor-shed' => 'Rimessa dei trattori', 'irrigation-pumps' => "Pompe per l'irrigazione",
        'circular-fields-aerial' => "Campi circolari dall'alto", 'irrigation-at-sunset' => 'Irrigazione al tramonto', 'onion-flower' => 'Fiore di cipolla',
    ],
    'ar' => [
        'green-fields' => 'حقول خضراء', 'crop-rows' => 'صفوف المحاصيل', 'cultivated-fields' => 'حقول مزروعة',
        'maize-fields' => 'حقول الذرة', 'farm-sprayer' => 'رشاشة زراعية', 'tractor' => 'جرّار',
        'irrigation-at-dusk' => 'الري عند الغسق', 'tractor-in-field' => 'جرّار في الحقل', 'farmland-aerial' => 'أراضٍ زراعية من الجو',
        'field-irrigation' => 'ري الحقول', 'harvesting-aerial' => 'الحصاد من الجو', 'irrigated-plots' => 'قطع أرض مرويّة',
        'sunset' => 'غروب الشمس', 'tractor-shed' => 'حظيرة الجرّارات', 'irrigation-pumps' => 'مضخات الري',
        'circular-fields-aerial' => 'حقول دائرية من الجو', 'irrigation-at-sunset' => 'الري عند الغروب', 'onion-flower' => 'زهرة البصل',
    ],
    'hi' => [
        'green-fields' => 'हरे-भरे खेत', 'crop-rows' => 'फ़सलों की कतारें', 'cultivated-fields' => 'जुते हुए खेत',
        'maize-fields' => 'मक्के के खेत', 'farm-sprayer' => 'खेत में छिड़काव मशीन', 'tractor' => 'ट्रैक्टर',
        'irrigation-at-dusk' => 'शाम के धुंधलके में सिंचाई', 'tractor-in-field' => 'खेत में ट्रैक्टर', 'farmland-aerial' => 'ऊपर से खेतों का दृश्य',
        'field-irrigation' => 'खेत की सिंचाई', 'harvesting-aerial' => 'ऊपर से कटाई का दृश्य', 'irrigated-plots' => 'सिंचित भूखंड',
        'sunset' => 'सूर्यास्त', 'tractor-shed' => 'ट्रैक्टर शेड', 'irrigation-pumps' => 'सिंचाई पंप',
        'circular-fields-aerial' => 'ऊपर से गोल खेत', 'irrigation-at-sunset' => 'सूर्यास्त के समय सिंचाई', 'onion-flower' => 'प्याज़ का फूल',
    ],
    'zh' => [
        'green-fields' => '绿色田野', 'crop-rows' => '成行的作物', 'cultivated-fields' => '耕作过的田地',
        'maize-fields' => '玉米田', 'farm-sprayer' => '农田喷雾机', 'tractor' => '拖拉机',
        'irrigation-at-dusk' => '黄昏时的灌溉', 'tractor-in-field' => '田间的拖拉机', 'farmland-aerial' => '农田航拍',
        'field-irrigation' => '田间灌溉', 'harvesting-aerial' => '收割航拍', 'irrigated-plots' => '灌溉地块',
        'sunset' => '日落', 'tractor-shed' => '拖拉机棚', 'irrigation-pumps' => '灌溉水泵',
        'circular-fields-aerial' => '圆形田地航拍', 'irrigation-at-sunset' => '日落时的灌溉', 'onion-flower' => '洋葱花',
    ],
];
$descriptions = [];
$names = ['galana' => 'Galana Farm'];
foreach (json_decode(file_get_contents(__DIR__.'/photo-manifest.json'), true, 512, JSON_THROW_ON_ERROR) as $photo) {
    $name = $names[$photo['destination']];
    $alt = ['en' => ucfirst(str_replace('-', ' ', $photo['description'])).' — '.$name];
    foreach ($translations as $language => $texts) if (isset($texts[$photo['description']])) $alt[$language] = $texts[$photo['description']].' — '.$name;
    $descriptions[$photo['destination']][$photo['asset']] = $alt;
}
return $descriptions;
