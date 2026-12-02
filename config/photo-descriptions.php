<?php
declare(strict_types=1);
// Photo alt text, one value per site language. English is built from each photo's description slug in
// photo-manifest.json; other languages translate the slug in $translations (a slug a language doesn't list
// shows the English text).
$translations = [
    // 'green-fields' => ['fr' => 'Champs verts'],
];
$descriptions = [];
$names = ['galana' => 'Galana Farm'];
foreach (json_decode(file_get_contents(__DIR__.'/photo-manifest.json'), true, 512, JSON_THROW_ON_ERROR) as $photo) {
    $name = $names[$photo['destination']];
    $alt = ['en' => ucfirst(str_replace('-', ' ', $photo['description'])).' — '.$name];
    foreach ($translations[$photo['description']] ?? [] as $language => $text) $alt[$language] = $text.' — '.$name;
    $descriptions[$photo['destination']][$photo['asset']] = $alt;
}
return $descriptions;
