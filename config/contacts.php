<?php
declare(strict_types=1);
// In the order visitors see them. phone_public: whether the website shows the phone number; as the site owner asked,
// only Pravin's is. Emails to visitors and staff still carry every number.
return [
    'galana' => [
        'name' => 'Galana Farm',
        'people' => [
            ['name' => 'Pravin Kerai', 'phone' => '+254 790 225592', 'tel' => '+254790225592', 'email' => 'pravin.kerai@nyumbagri.com', 'phone_public' => true],
            ['name' => 'Jaco Coertze', 'phone' => '0706 093132', 'tel' => '+254706093132', 'email' => 'jangabriel@nyumbagri.com', 'phone_public' => false],
            ['name' => 'Giles Littlewood', 'phone' => '+254 728 999990', 'tel' => '+254728999990', 'email' => 'giles@nyumba.com', 'phone_public' => false],
        ],
    ],
];
