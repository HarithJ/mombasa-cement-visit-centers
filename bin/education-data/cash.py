"""Adds the crops the KNBS food-crop annexes leave out: tea, coffee, sugarcane, nuts, oil crops, wheat, rice and more.

  python cash.py ../../public/assets/education-data.json        (after build.py and picks.py)

Every figure is copied from a published county table. Each column is checked against the total printed under it.
  A = National Agriculture Production Report 2025, KNBS      B = National Agriculture Production Report 2024, KNBS
Writes counties[..].more[crop] = [ha 2020, tonnes 2020, ... ha 2024, tonnes 2024]; None = not published.
Sugarcane tonnes are sugar made: the cane weights by county in B are marked "calculated", so they are not used.
"""
import json, sys

def T(text, total=None, slack=.6):
    """rows 'County a b c'; checks columns against the printed totals"""
    rows = {}
    for line in text.strip().splitlines():
        p = line.replace(',', '').split('|'); rows[p[0].strip()] = [None if x in '-.' else float(x) for x in p[1].split()]
    for i, t in enumerate(total or []):
        s = sum(r[i] or 0 for r in rows.values())
        if t is not None and abs(s - t) > max(slack, t * .0002): print(f'  column {i} of {next(iter(rows))}..: rows add to {s:,.1f}, printed total {t:,.1f}')
    return rows

# A table 5.2.2 hectares 2020-2024. Two rows join neighbours: Trans Nzoia with Bungoma, Kakamega with Vihiga
TEA_HA = T('''Kiambu|17967.5 18523.2 19096.1 19096.1 19096.1
Murang'a|16313.7 16818.3 17338.4 17338.4 17577.2
Meru|11886.5 12254.1 12633.1 12633.1 12952.0
Tharaka-Nithi|1694.2 1746.6 1800.6 1800.6 1800.6
Nyeri|7379.9 7608.1 7843.4 7843.4 7843.4
Kirinyaga|7777.3 8017.9 8265.8 8265.8 8265.8
Embu|4354.0 4488.6 4627.5 4627.5 4627.5
Kericho|37929.8 39102.9 40312.3 40981.3 39201.4
Bomet|41996.7 43295.5 44634.6 45375.3 47202.1
Trans Nzoia|1030.3 1062.2 1095.0 1095.0 807.3
Kakamega|848.6 874.8 901.9 901.9 901.9
Nandi|34795.3 35871.4 36980.8 37594.6 38532.3
Nyamira|15132.6 15600.6 16083.1 16083.1 16083.1
Kisii|7944.7 8190.4 8443.7 8443.7 8443.7
Nakuru|3175.9 3274.2 3375.4 3375.4 2758.7
Narok|1243.5 1282.0 1321.6 1321.6 1321.6
Elgeyo-Marakwet|940.8 969.9 999.9 999.9 999.9''', [212411.3, 218980.7, 225753.3, 227776.7, 228414.7])
# A table 5.2.1(c) green leaf, kg
TEA_KG = T('''Kericho|435968487 435289445 432942324 445595887 449832091.1
Bomet|388904155 393139166 412947191 470330041 489228073.1
Nandi|393976902 380706414 369808464 415145611 462584506.8
Nyamira|176210755 165251944 160831410 167036937 157380547.1
Kisii|100429842 79026525 84436904 79080581 102042179.8
Nakuru|21796894 22500962 33754129 36122114 31487901.5
Trans Nzoia|15532186 11496816 10950158 12580413 9714904.4
Kakamega|14119034 10899848 9018857 10411841 13562992.4
Narok|13757905 13418704 13216042 15930182 14380580.5
Elgeyo-Marakwet|5348663 10763282 9998907 8763959 4050505.0
Murang'a|228081839 207426312 201752575 200855899 217014406.9
Kiambu|203993750 176117931 167566554 165716372 181474234.3
Meru|136675160 125329901 134965561 139300516 131957503.7
Nyeri|105658005 95722202 82083412 92097075 103477423.3
Kirinyaga|96019187 88297120 77449931 88947907 96244826.8
Embu|62749779 52951182 53442682 55889799 58443040.8
Tharaka-Nithi|21303236 17451813 18770605 19800623 20654613.3''', [2420525779, 2285789567, 2273935706, 2423605757, 2543530330.7])
# A table 5.1.1 hectares, crop years 2021/22, 2022/23, 2023/24
COFFEE_HA = T('''Baringo|1215.4 1355 1562
Bomet|273 293 304
Bungoma|7725 8098 8262
Busia|200 214 225
Elgeyo-Marakwet|154 192 244
Embu|6881.9 6888 7078
Homa Bay|429 455 464
Kajiado|5.4 15 17
Kakamega|351 384 400
Kericho|4842 5099 5457
Kiambu|20369 20369 19746
Kirinyaga|10089.1 10213 10412
Kisii|4579 4590 4683
Kisumu|106 237 250
Laikipia|56.4 58 77
Machakos|8013 8029 8098
Makueni|1695 1695 1841
Meru|8708.4 8787 8995
Migori|835 835 857
Murang'a|9413 9471 9321
Nairobi|181 181 184
Nakuru|1999.2 2052 2097
Nandi|1915 2319 2486
Narok|337.2 360 377
Nyamira|2710.5 2711 2781
Nyeri|9841 9987 10016
Siaya|37 37 43
Taita Taveta|10 10 12
Tharaka-Nithi|3680.9 3741 3858
Trans Nzoia|2198 2360 2406
Uasin Gishu|341 662 723
Vihiga|15 19 20
West Pokot|178 186 207''', [109384.4, 111902, 113502], 2)
# B annex 11 clean coffee, tonnes, crop years 2019/20 to 2022/23
COFFEE_T = T('''Baringo|93.1 147 177.5 183.6
Bomet|12.6 31.2 43 38.9
Bungoma|2105.3 1897 2968.1 2572.8
Busia|6 8.6 .3 33.3
Elgeyo-Marakwet|43.5 74.3 95 95.4
Embu|2561.2 1592.7 2343.8 1932
Homa Bay|35.4 16.4 11.7 16.2
Kajiado|- 5.9 7.2 6.9
Kakamega|15.3 18.5 28.2 28.9
Kericho|2197.7 2965.3 4326.3 4724.1
Kiambu|7467.9 7804.1 10637 9460.3
Kirinyaga|5444.1 6028.2 8777 8405.5
Kisii|2273.7 548 1216.8 1147.9
Kisumu|12.9 41.6 56.5 62.5
Laikipia|3.9 4.4 7.4 10.4
Machakos|1136 731.5 1298.4 1282.4
Makueni|120.6 52.1 81.7 61
Meru|1532.4 1622.3 2506.2 2365.9
Migori|134.8 100.2 65.6 57.6
Murang'a|4700.8 3100.1 5558.4 5129.7
Nairobi|6.1 113.9 17.7 16.9
Nakuru|371.5 832.4 676.8 619.4
Nandi|576.2 993.3 1446.6 1551.8
Narok|1.4 9.1 77.8 79.5
Nyamira|1013.6 295.3 801 734.4
Nyeri|3950.6 3693.3 6822.9 6315.7
Siaya|531.3 .3 - 1.4
Tharaka-Nithi|480.1 861 873.6 805.9
Trans Nzoia|24.3 785.9 783.6 767.4
Uasin Gishu|.9 104.4 80.7 92.5
Vihiga|19.7 .3 .2 6
West Pokot|- 33.6 33.9 42.3''', [36872.8, 34512.2, 51820.7, 48648.5], 2)
# B annex 12 hectares under cane 2020-2023
CANE_HA = T('''Bungoma|38688 39430 41153 50628
Kakamega|37207 44276 57466 47866
Kisumu|27703 28673 27448 29516
Busia|17777 17221 20692 22337
Migori|19514 10326 16976 17498
Trans Nzoia|4604 7638 6958 6269
Uasin Gishu|3041 4049 3274 3883
Nandi|14538 17175 17227 23801
Kericho|7443 10625 9661 14751
Homa Bay|6386 14104 13692 14311
Narok|15273 18524 19211 17447
Kisii|1103 2475 648 1759
Siaya|543 539 635 1485
Kwale|6693 7382 7467 7467
Vihiga|- 569 0 0''', [200513, 223006, 242508, 259018], 2)
# A table 5.3.3 sugar made, tonnes 2020-2024
SUGAR = T('''Bungoma|116498 123811 135173 92409 152650
Kakamega|112038 139027 188756 87367 159975
Kisumu|83420 90033 90157 53874 91190
Busia|53530 54074 67966 40770 64477
Migori|58761 32424 55760 31938 61013
Trans Nzoia|13864 23983 22855 11442 22253
Uasin Gishu|9157 12714 10754 7088 11802
Nandi|43777 53930 56585 43443 66948
Kericho|22412 33363 31733 26924 45812
Homa Bay|19230 44287 44973 26122 45309
Narok|45990 58166 63101 31846 54899
Kisii|3321 7772 2128 3210 6745
Siaya|1635 1692 2086 2710 10932
Kwale|20154 23180 24526 13629 21335
Vihiga|- 1787 0 0 0
West Pokot|- - - - 113''', [603787, 700243, 796553, 472772, 815454], 2)
# B table 3.5 wheat: hectares, tonnes for 2020 to 2023
WHEAT = T('''Narok|63394 185287 48595 139055 55770 167926 49090 130872
Nakuru|23232 98909 32271 117151 26992 112218 21304 72252
Uasin Gishu|13791 42369 22202 42336 15992 35944 12316 38798
Meru|10685 32875 10990 20275 6785 21712 7225 24363
Laikipia|5434 23265 4136 14784 7192 18830 5920 24110
Samburu|1000 4050 1200 2700 2800 2772 4200 8820
Nyandarua|2380 8027 2228 7172 1915 6004 2516 7160
Baringo|150 257 190 475 160 320 240 1080
Nyamira|876 438 894 671 798 431 889 571
Elgeyo-Marakwet|191 496 177 560 178 374 179 500
Trans Nzoia|1520 3456 760 1720 126 285 187 408
Bungoma|134 416 186 465 159 318 113 260
Nyeri|2924 4776 1024 1711 662 1543 235 251
Marsabit|26 75 27 27 25 20 26 47''', [125737, 404696, 124880, 349102, 119554, 368697, 104440, 309492], 3)
# B table 3.13 barley: hectares, tonnes for 2020 to 2023
BARLEY = T('''Narok|2482 8018 4670 14827 2685 7797 9350 19075
Nakuru|3921 12345 4174 10296 4137 10075 3245 11322
Meru|4450 14465 4450 7915 670 2144 620 2232
Nyandarua|- - - - - - 59 215
Laikipia|- - - - 20 63 18 32
Uasin Gishu|160 - - - - - - -''', [11013, 34828, 13294, 33038, 7512, 20079, 13292, 32876], 1)
# B annex 13 sisal estates, hectares 2020-2023; A table 5.4(b) fibre 2021-2024 (2020 from B)
SISAL_HA = T('''Makueni|5250 5250 5250 5250
Kilifi|4599 5250 5250 5250
Taita Taveta|12175 11524 11524 11524
Baringo|2520 2520 2520 2520
Nakuru|4200 4200 4200 5288
Kwale|5880 5880 5880 5880''', [34624, 34624, 34624, 35712])
SISAL_T = T('''Taita Taveta|10975.4 12802 12564 8790 9462.9
Makueni|6651.1 6279 6975 6108 7347.7
Kilifi|4674.7 3639 4220 3752 4381.7
Nakuru|2947.7 2906 3005 2678 4180.9
Baringo|2275.5 2525 2371 2183 2217.9
Kwale|2120 2814 1716 983 2055
Others|683 1244 1399 1083 1247.5''', [30327.4, 32209, 32251, 25577, 30893.4], 1.5)
# A table 5.5(d) cotton: hectares 2020-2024, seed cotton 2020-2024
COTTON = T('''Baringo|200.4 148 211 700.4 607.3 157.1 69 88 122.4 281.3
Bungoma|120 72 101 114.6 364.4 52 3 6 29.7 15.2
Busia|1237.2 1400 951 2226.7 1476.5 150 36 68 167.4 402.8
Elgeyo-Marakwet|40.8 24 23 22.3 60.7 30.1 20 9 8.5 23
Embu|160 396 336 273.3 182.2 54.7 7 12 23.2 17.1
Homa Bay|1383.2 840 1822 2238.9 2631.6 468 224 487 452.1 289.4
Kilifi|60 20 44 42.9 174.5 31.3 2 28 70.4 44.6
Kirinyaga|12 28 31 34.4 101.2 7.9 7 8 10.3 6.6
Kisumu|99 60 130 1255.1 323.9 78.8 34 110 37.3 29.7
Kitui|1600 834 304 182.2 985.4 297.4 100 111 110.2 144
Kwale|100 24 31 39.3 41.7 27.5 13 32 21 20.5
Lamu|520 800 1134 1821.9 3279.4 861.1 203 2267 2142.1 3408.4
Machakos|400 520 162 139.3 60.7 46.3 31 7 4.1 16.1
Makueni|1000 458 223 115.4 81 117.4 31 16 64.1 43.5
Meru|600 2688 1518 1295.5 3157.9 693.9 211 128 263.9 1058.8
Migori|40 20 40 24.3 42.9 3 10 2 .5 2.8
Murang'a|8 - - - 81 1 - - - 2.8
Siaya|1940 1400 1053 998 1524.7 188.9 191 331 200 311.1
Taita Taveta|40 40 40 93.1 182.2 29.8 18 37 50.4 46.3
Tana River|40 56 - 60.7 4 35.8 65 - 4 1.6
Tharaka-Nithi|200 812 425 465.6 1113.4 46.7 24 15 80.5 68.1''', [9800.6, 10640, 8579, 12143.7, 16476.5, 3378.6, 1299, 3762, 3862.2, 6233.8], 2)
# A table 5.6.3 pyrethrum dry flowers, kg 2020-2024
PYRETHRUM = T('''Nakuru|194539 261320 452430 772035 769451
Bomet|5152 32603 112566 319001 212563
Nyandarua|35250 121901 204939 272055 243621
West Pokot|20001 44980 61604 113050 69487
Kericho|669 15176 49465 88398 81102
Elgeyo-Marakwet|895 1078 4010 36188 117358
Meru|2410 622 10122 27477 29462
Nyeri|4341 1296 11753 13742 44004
Baringo|684 1750 3813 10551 12244
Uasin Gishu|5256 4218 4349 8501 17422
Narok|1197 1297 3215 7603 3342
Kisii|1203 1540 3067 5697 3847
Laikipia|1385 10123 17836 2530 24619
Nyamira|891 1382 1872 2205 751
Kiambu|1191 701 688 664 1919
Nandi|82 162 83 304 3254
Bungoma|9750 401 60 0 130
Trans Nzoia|18 14 0 0 0''', [284914, 500564, 941872, 1680001, 1634446], 5)
# A tables 6.1 to 6.8: hectares 2023, tonnes 2023, hectares 2024, tonnes 2024
TWO = {
 'coconut': T('''Kilifi|32815 33138 33275 37003
Kwale|29695 39119 30121 41259
Lamu|10178 6449 10312 7232
Tana River|1015 838 1019 870
Mombasa|145 1463 140 382
Taita Taveta|143 660 145 409''', [73991, 81667, 75012, 87155]),
 'cashew': T('''Kilifi|10315 3525 10219 2891
Kwale|6835 2280 6716 2114
Lamu|5794 2398 5813 2267
Taita Taveta|598 223.7 601 270.7
Tana River|432 480 418 165.3
Tharaka-Nithi|287 61.2 289 70.4
Makueni|147 13.9 156 15.8
Embu|29 7 34 8.8''', [24437, 8988.8, 24246, 7803]),
 'macadamia': T('''Murang'a|2355 11108 2022 9756
Meru|1390 7530 1950 9931
Embu|1101 5337 1237 5813
Kiambu|994 5105 953 4956
Kirinyaga|879 4301 902 4357
Trans Nzoia|506 3208 515 3231
Nyeri|487 2615 501 2649
Tharaka-Nithi|281 1660 291 1694
Machakos|154 957 161 1123
Nyandarua|143 867 147 1071
Baringo|92 570 102 989
Busia|59 6 61 402
Taita Taveta|79 512 97 809
Elgeyo-Marakwet|57 59 63 409
Makueni|47 52 53 259
Uasin Gishu|63 57 103 816
Others|139 420 178 918''', [8826, 44364, 9336, 49183]),
 'groundnuts': T('''Homa Bay|4217 4687 3976 3444
Kakamega|2019 2244 1987 1590
Migori|2139 2377 2029 1995
Kisumu|492 546 371 502
Siaya|766 851 932 982.6
Bungoma|780 867 639 575
Busia|401 445 591 1165
Elgeyo-Marakwet|284 315 612 338
Vihiga|423 471 623 99
Meru|1698 1887 1156 502
Kisii|145 162 130 284
Tharaka-Nithi|143 159 164 48
West Pokot|826 918 719 530
Trans Nzoia|141 157 187 185
Lamu|61 68 78 80
Kwale|64 71 89 647
Baringo|20 22 53 61
Taita Taveta|62 69 31 25
Tana River|112 124 89 80
Others|106 118 174 193''', [14899, 16558, 14630, 13325.6]),
 'bambara': T('''Busia|25 58.4 29 65.2
Kakamega|83 217.4 95 231.8
Bungoma|5 13.4 7 15.1
Vihiga|17 50.8 14 43.2
Lamu|15 45 9 37.9
Kwale|2 4.8 2.9 5.1''', [147, 389.8, 156.9, 398.3]),
 'sesame': T('''Lamu|4501 2887 7210 4959
Busia|103 70 96 66
Mandera|647 406 512 359
Tana River|302 42 509 386
Bungoma|12 9 13 10
Siaya|18 11 23 14
Kakamega|10 7 11 8
Homa Bay|19 5 16 9
Others|332 208 297 193''', [5944, 3645, 8687, 6004]),
 'canola': T('''Nakuru|1192 4314 1140 3801
Laikipia|1205 3723 1152 3842
Meru|842 2071 805 2685
Narok|244 890 233 778
Uasin Gishu|193 712 184 615
Nyeri|142 490 135 453
Trans Nzoia|152 455 145 492
Baringo|102 473 97 325
Samburu|138 413 132 440
Nyandarua|156 508 149 497
Elgeyo-Marakwet|92 338 88 293
Bungoma|51 216 48.8 163''', [4509, 14603, 4309, 14384]),
 # Murang'a 2023: printed as 519 t from 7 ha, but the printed total only works with 7.7 t, so it is left out
 'sunflower': T('''Siaya|815 1217 3498 6873
Homa Bay|1050 1600 5387 5097
Bungoma|939 1487 3413 4061
Kakamega|140 180 2562 3610
Trans Nzoia|- - 3087 3430
Taita Taveta|65 71 3509 2340
Uasin Gishu|313 530 1174 2117
Migori|950 1400 2591 1921
Nyeri|12 11 1215 1550
Meru|70 90 1299 1403
Tharaka-Nithi|- - 1200 1296
Embu|20 24 1025 1107
Nakuru|564 890 513.2 1019
Makueni|32 35 1479 903
Lamu|82 113 1053 790
Kirinyaga|- - 728 786
West Pokot|- - 3 3
Laikipia|704 1100 647 700
Kisumu|- - 374 537
Busia|610 910 364 501
Kitui|41 43 250 402
Bomet|- - 297 392
Machakos|- - 139 157
Kajiado|- - 43 66
Vihiga|- - 49 61
Elgeyo-Marakwet|- - 50 54
Narok|638 950 26 34
Nyandarua|- - 33 34
Kericho|- - 28 30
Baringo|- - 15 14
Kilifi|28 27 2 1.5
Kwale|55 60 3 3.2
Murang'a|7 - 8 561.3''', [7135, 10738, 36064.2, 41854]),
}
# A table 5.7.1 bixa hectares 2022-2024 (no harvest by county)
BIXA = T('''Lamu|775 1836.4 1928.2
Kwale|1282 1461 1534.1
Tana River|14 22 23.1
Elgeyo-Marakwet|3 5.5 5.5
Baringo|6 5 5
Makueni|2 4 4
Homa Bay|7 3.8 3.8
Kilifi|3 3.8 3.9''', [2092, 3341.5, 3507.6])
# Rice in the national irrigation schemes, crop years 2019/20 to 2023/24. Mwea: A table 3.5 (land counts every crop in the year;
# 2020 and 2022/23 land from B table 3.6). Other schemes: A table 3.6, paddy only.
RICE = {'Kirinyaga': [25911, 141920, 25026, 148670, 25570, 137769, 25709, 153654, 26313, 155985],
        'Kisumu': [None, 9600 + 5704 + 8062, None, 8338 + 8907 + 3169 + 8184, None, 9268 + 14227 + 5404 + 8366, None, 9520 + 14400 + 6561 + 10521, None, 9682 + 23086 + 9920 + 15400],
        'Busia': [None, 3492, None, 5751, None, 8831, None, 9454, None, 17505],
        'Tana River': [None, 1728 + 1200, None, 3670 + 658, None, 10739 + 2462, None, 9024 + 4942, None, 14400 + 7100],
        'Migori': [None, 5600, None, 4760, None, 5460, None, 6592, None, 19600]}

def pairs(ha, t, first_ha, first_t, k=1):
    out = {}
    for n in {**ha, **t}:
        g = [None] * 10
        for i, v in enumerate(ha.get(n, [])): g[(first_ha + i) * 2] = v
        for i, v in enumerate(t.get(n, [])): g[(first_t + i) * 2 + 1] = None if v is None else v / k
        out[n] = g
    return out

MORE = {
 'tea': pairs(TEA_HA, TEA_KG, 0, 0, 1000), 'coffee': pairs(COFFEE_HA, COFFEE_T, 2, 0), 'sugarcane': pairs(CANE_HA, SUGAR, 0, 0),
 'wheat': {n: v + [None, None] for n, v in WHEAT.items()}, 'barley': {n: v + [None, None] for n, v in BARLEY.items()},
 'sisal': pairs(SISAL_HA, SISAL_T, 0, 0), 'cotton': pairs({n: v[:5] for n, v in COTTON.items()}, {n: v[5:] for n, v in COTTON.items()}, 0, 0),
 'pyrethrum': pairs({}, PYRETHRUM, 0, 0, 1000), 'bixa': pairs(BIXA, {}, 2, 0), 'rice': RICE,
 **{k: {n: [None] * 6 + v for n, v in t.items()} for k, t in TWO.items()},
}
NAMES = {'sugarcane': 'Sugarcane', 'sisal': 'Sisal', 'pyrethrum': 'Pyrethrum', 'rice': 'Rice', 'canola': 'Canola', 'bixa': 'Bixa', 'bambara': 'Bambara nuts'}
JOINED = {('tea', 'Trans Nzoia'): 'Bungoma', ('tea', 'Kakamega'): 'Vihiga'}
last = lambda g, o: next((g[i] for i in range(8 + o, -1, -2) if g[i] is not None), None)

# Needs of three crops the food tables do not cover: rice and sisal from FAO EcoCrop, pyrethrum from KALRO's 2024 climate sheet.
# (months in the field, year's average heat it is grown at in Kenya, needs)
EXTRA = {'rice': (5, (20, 99), {'t': [10, 20, 30, 36], 'r': [1000, 1500, 2000, 4000], 'p': [4.5, 5.5, 7, 9]}, 'grain'),
         'sisal': (0, (19, 99), {'t': [10, 15, 27, 45], 'r': [500, 900, 1250, 1800], 'p': [5.5, 6, 7.5, 8]}, 'cash'),
         'pyrethrum': (0, (10, 18.5), {'t': [6, 10, 18, 22], 'r': [750, 1000, 1600, 2400], 'p': [5, 5.6, 6.5, 7.8]}, 'cash')}
def trap(v, q):
    a, b, c, e = q
    return 0 if v <= a or v >= e else (v - a) / (b - a) if v < b else 1 if v <= c else (e - v) / (e - c)
def suit(c, k):
    n, (lo, hi), q, _ = EXTRA[k]; best = None
    for s in (2, 3, 9, 10) if n else [0]:
        ix = [(s + i) % 12 for i in range(n or 12)]; T = trap(sum(c['t'][i] for i in ix) / len(ix), q['t']) if lo <= sum(c['t']) / 12 <= hi else 0
        R, S = trap(sum(c['r'][i] for i in ix), q['r']), trap(c['soil']['phh2o'], q['p']); w = min(T, S)
        x = [round(min(w, R) * 100), round(w * 100), s if n else None, min((T, 'heat'), (R, 'rain'), (S, 'soil'))[1]]
        if best is None or x[0] > best[0]: best = x
    return best

def add(d):
    for k, (n, _, q, kind) in EXTRA.items():
        d['crops'][k] = {'name': NAMES[k], 'months': n, 'kind': kind, 'need': q}
        for c in d['counties'].values(): c['fit'][k] = suit(c, k)
    by = {c['name'].replace(' City', ''): c for c in d['counties'].values()}
    for c in by.values(): c['more'] = {}; c['joined'] = {}
    for k, t in MORE.items():
        if k in NAMES: d['crops'].setdefault(k, {'name': NAMES[k]})
        land = sum(g[i] for g in t.values() for i in range(0, 10, 2) if g[i] and g[i + 1]); crop = sum(g[i + 1] for g in t.values() for i in range(0, 10, 2) if g[i] and g[i + 1])
        for n, g in t.items():
            if n == 'Others': continue
            for i in range(0, 10, 2):                                      # a harvest over 5 times Kenya's average cannot be right
                if k != 'sugarcane' and g[i] and g[i + 1] and g[i + 1] / g[i] > 5 * crop / land: print('dropped', n, k, 2020 + i // 2, g[i], g[i + 1]); g[i + 1] = None
            if not (last(g, 0) or last(g, 1)): continue
            by[n]['more'][k] = [None if v is None else round(v) if v >= 100 else round(v, 1) for v in g]
            if (k, n) in JOINED: by[n]['joined'][k] = JOINED[k, n]; by[JOINED[k, n]]['joined'][k] = n
    for n, c in by.items():
        everything = {**c['grown'], **c['more']}
        planted = sorted((k for k in everything if last(everything[k], 0)), key=lambda k: -last(everything[k], 0))
        # crops that fill a county's fields belong in its suggestions: at most two, ahead of the food crops
        front = [k for k in planted[:4] if k in c['more'] and (k in c['fit'] or k == 'sugarcane') and last(everything[k], 0) >= .08 * last(everything[planted[0]], 0)][:2]
        c['best'] = front + [k for k in c['best'] if k not in front][:5 - len(front)]
        for l in ('alt', 'irr'): c[l] = [k for k in c[l] if k not in c['best']]
        c['alt'] = [k for k in c['alt'] if k not in planted[:6]]
        yield n, planted, everything

if __name__ == '__main__':
    d = json.load(open(sys.argv[1], encoding='utf-8'))
    for n, p, e in add(d): print(f"{n}: {', '.join(f'{k} {last(e[k], 0):,.0f}' for k in p[:6])} | BEST {','.join(next(c for c in d['counties'].values() if c['name'].replace(' City', '') == n)['best'])}")
    json.dump(d, open(sys.argv[1], 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
