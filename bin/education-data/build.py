# Joins every source into the two files the Education page reads. Usage: build.py <data folder> <website folder>
import csv, json, statistics as st, sys
D, SITE = sys.argv[1], sys.argv[2]
L = lambda n: json.load(open(f'{D}/{n}.json', encoding='utf-8'))
crops24, soil, clim, sun, mp = L('crops'), L('soil'), L('climate-mean'), L('solar'), L('map')
rain = L('rain-mean')
for n in clim: clim[n]['r'] = rain[n]['r']
MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()

# name, FAO EcoCrop row, months in the field (0 = tree or perennial), kind, seasons note
CROPS = {
 'maize': ('Maize', 'Zea mays ssp. mays', 5, 'grain'), 'beans': ('Beans', 'Phaseolus vulgaris', 3, 'grain'),
 'sorghum': ('Sorghum', 'Sorghum bicolor', 4, 'grain'), 'millet': ('Finger millet', 'Eleusine coracana ssp. coracana', 4, 'grain'),
 'pearlmillet': ('Pearl millet', 'Pennisetum glaucum', 3, 'grain'), 'cowpeas': ('Cowpeas', 'Vigna unguiculata ssp. unguiculata', 3, 'grain'),
 'greengrams': ('Green grams (ndengu)', 'Vigna radiata', 3, 'grain'), 'pigeonpeas': ('Pigeon peas', 'Cajanus cajan', 6, 'grain'),
 'potatoes': ('Irish potatoes', 'Solanum tuberosum', 4, 'root'), 'sweetpotatoes': ('Sweet potatoes', 'Ipomoea batatas', 5, 'root'),
 'cassava': ('Cassava', 'Manihot esculenta', 0, 'root'), 'groundnuts': ('Groundnuts', 'Arachis hypogaea', 4, 'grain'),
 'wheat': ('Wheat', 'Triticum aestivum', 5, 'grain'), 'barley': ('Barley', 'Hordeum vulgare', 4, 'grain'),
 'sunflower': ('Sunflower', 'Helianthus annuus', 4, 'oil'), 'sesame': ('Sesame (simsim)', 'Sesamum indicum', 4, 'oil'),
 'soybeans': ('Soya beans', 'Glycine max', 4, 'oil'), 'cotton': ('Cotton', 'Gossypium hirsutum', 6, 'cash'),
 'onions': ('Onions', 'Allium cepa var. cepa', 4, 'veg'), 'tomatoes': ('Tomatoes', 'Lycopersicon esculentum', 4, 'veg'),
 'cabbage': ('Cabbage', 'Brassica oleracea var. capitata', 4, 'veg'), 'kale': ('Kale (sukuma wiki)', 'Brassica oleracea var. acephala', 4, 'veg'),
 'carrots': ('Carrots', 'Daucus carota', 4, 'veg'), 'peas': ('Garden peas', 'Pisum sativum', 3, 'veg'),
 'chilli': ('Chillies and peppers', 'Capsicum annuum', 5, 'veg'), 'watermelon': ('Watermelon', 'Citrullus lanatus', 3, 'veg'),
 'avocado': ('Avocado', 'Persea americana ssp. guatemalan', 0, 'fruit'), 'mango': ('Mango', 'Mangifera indica', 0, 'fruit'),
 'banana': ('Bananas', 'Musa acuminata', 0, 'fruit'), 'pawpaw': ('Pawpaw', 'Carica papaya', 0, 'fruit'),
 'passion': ('Passion fruit', 'Passiflora edulis var. edulis', 0, 'fruit'), 'macadamia': ('Macadamia', 'Macadamia tetraphylla', 0, 'fruit'),
 'cashew': ('Cashew', 'Anacardium occidentale', 0, 'fruit'), 'coconut': ('Coconut', 'Cocos nucifera', 0, 'fruit'),
 'dates': ('Date palm', 'Phoenix dactylifera', 0, 'fruit'), 'coffee': ('Coffee', 'Coffea arabica', 0, 'cash'), 'tea': ('Tea', 'Camellia sinensis', 0, 'cash'),
}
OTHER = {'sugarcane': 'Sugarcane', 'sisal': 'Sisal', 'pyrethrum': 'Pyrethrum', 'rice': 'Rice'}
# Counties each crop is recorded in by the KNBS report (tables 5.1.1, 5.2.1, 5.3.3, 5.4b, 5.5d, 5.6.3, 6.1-6.6, sections 3.1.3 and 3.1.6)
ALSO = {k: v.split(',') for k, v in {
 'tea': "Kericho,Bomet,Nandi,Nyamira,Kisii,Nakuru,Trans Nzoia,Kakamega,Narok,Elgeyo-Marakwet,Murang'a,Kiambu,Meru,Nyeri,Kirinyaga,Embu,Tharaka",
 'coffee': "Baringo,Bungoma,Embu,Homa Bay,Kakamega,Kericho,Kiambu,Kirinyaga,Kisii,Machakos,Makueni,Meru,Migori,Murang'a,Nakuru,Nandi,Narok,Nyamira,Nyeri,Tharaka,Trans Nzoia,Uasin Gishu",
 'sugarcane': 'Bungoma,Kakamega,Kisumu,Busia,Migori,Trans Nzoia,Uasin Gishu,Nandi,Kericho,Homa Bay,Narok,Siaya,Kwale',
 'sisal': 'Taita Taveta,Makueni,Kilifi,Nakuru,Baringo,Kwale', 'pyrethrum': 'Nakuru,Bomet,Nyandarua,West Pokot,Kericho,Meru,Nyeri,Baringo,Uasin Gishu,Narok,Kisii,Laikipia,Nyamira,Kiambu',
 'cotton': "Baringo,Bungoma,Busia,Elgeyo-Marakwet,Embu,Homa Bay,Kilifi,Kirinyaga,Kisumu,Kitui,Kwale,Lamu,Machakos,Makueni,Meru,Migori,Murang'a,Siaya,Taita Taveta,Tana River,Tharaka",
 'coconut': 'Kilifi,Kwale,Lamu,Tana River,Mombasa,Taita Taveta', 'cashew': 'Kilifi,Kwale,Lamu,Taita Taveta,Tana River,Tharaka,Makueni,Embu',
 'macadamia': "Murang'a,Meru,Embu,Kiambu,Kirinyaga,Trans Nzoia,Nyeri,Tharaka,Machakos,Nyandarua,Baringo,Busia,Taita Taveta,Elgeyo-Marakwet,Makueni,Uasin Gishu",
 'groundnuts': 'Homa Bay,Kakamega,Migori,Kisumu,Siaya,Bungoma,Busia,Elgeyo-Marakwet,Vihiga,Meru,Kisii,Tharaka,West Pokot,Trans Nzoia,Lamu,Kwale,Baringo,Taita Taveta,Tana River',
 'sesame': 'Lamu,Busia,Mandera,Tana River,Bungoma,Siaya,Kakamega,Homa Bay', 'barley': 'Narok,Nakuru,Laikipia,Meru,Samburu', 'rice': 'Kirinyaga,Kisumu',
}.items()}
# county: region, main town, bigger markets to supply
CO = {k: v.split('|') for k, v in {
 'Baringo': 'Rift Valley|Kabarnet|Nakuru,Eldoret', 'Bomet': 'Rift Valley|Bomet|Nakuru,Kisii', 'Bungoma': 'Western|Bungoma|Kisumu,Eldoret', 'Busia': 'Western|Busia|Kisumu,Uganda through the Busia border',
 'Elgeyo-Marakwet': 'Rift Valley|Iten|Eldoret,Nakuru', 'Embu': 'Eastern|Embu|Nairobi,Karatina', 'Garissa': 'North Eastern|Garissa|Nairobi,Dadaab', 'Homa Bay': 'Nyanza|Homa Bay|Kisumu,Kisii',
 'Isiolo': 'Eastern|Isiolo|Meru,Nairobi', 'Kajiado': 'Rift Valley|Kajiado|Nairobi,Namanga border', 'Kakamega': 'Western|Kakamega|Kisumu,Eldoret', 'Kericho': 'Rift Valley|Kericho|Nakuru,Kisumu',
 'Kiambu': 'Central|Kiambu|Nairobi,Thika', 'Kilifi': 'Coast|Kilifi|Mombasa,Malindi', 'Kirinyaga': 'Central|Kerugoya|Karatina,Nairobi', 'Kisii': 'Nyanza|Kisii|Kisumu,Nakuru',
 'Kisumu': 'Nyanza|Kisumu|Kisumu,Eldoret', 'Kitui': 'Eastern|Kitui|Nairobi,Machakos', 'Kwale': 'Coast|Kwale|Mombasa,Ukunda', 'Laikipia': 'Rift Valley|Nanyuki|Karatina,Nairobi',
 'Lamu': 'Coast|Lamu|Malindi,Mombasa', 'Machakos': 'Eastern|Machakos|Nairobi,Machakos', 'Makueni': 'Eastern|Wote|Nairobi,Mombasa', 'Mandera': 'North Eastern|Mandera|Wajir,Garissa',
 'Marsabit': 'Eastern|Marsabit|Isiolo,Moyale border', 'Meru': 'Eastern|Meru|Nairobi,Isiolo', 'Migori': 'Nyanza|Migori|Kisii,Kisumu', 'Mombasa': 'Coast|Mombasa|Mombasa,Kilifi',
 "Murang'a": "Central|Murang'a|Nairobi,Thika", 'Nairobi': 'Nairobi|Nairobi|Nairobi,Thika', 'Nakuru': 'Rift Valley|Nakuru|Nakuru,Nairobi', 'Nandi': 'Rift Valley|Kapsabet|Eldoret,Kisumu',
 'Narok': 'Rift Valley|Narok|Nairobi,Nakuru', 'Nyamira': 'Nyanza|Nyamira|Kisii,Kisumu', 'Nyandarua': 'Central|Ol Kalou|Nairobi,Nakuru', 'Nyeri': 'Central|Nyeri|Karatina,Nairobi',
 'Samburu': 'Rift Valley|Maralal|Isiolo,Nakuru', 'Siaya': 'Nyanza|Siaya|Kisumu,Busia', 'Taita Taveta': 'Coast|Voi|Mombasa,Nairobi', 'Tana River': 'Coast|Hola|Garissa,Malindi',
 'Tharaka': 'Eastern|Chuka|Nairobi,Meru', 'Trans Nzoia': 'Rift Valley|Kitale|Eldoret,Nakuru', 'Turkana': 'Rift Valley|Lodwar|Kakuma,Kitale', 'Uasin Gishu': 'Rift Valley|Eldoret|Eldoret,Nakuru',
 'Vihiga': 'Western|Vihiga|Kisumu,Kakamega', 'Wajir': 'North Eastern|Wajir|Garissa,Nairobi', 'West Pokot': 'Rift Valley|Kapenguria|Kitale,Eldoret'}.items()}
HERD = 'Turkana,Marsabit,Mandera,Wajir,Garissa,Samburu,Isiolo,Tana River,West Pokot,Baringo,Laikipia,Kajiado,Narok'.split(',')

# Average yearly temperature a crop is worth trying at in Kenya, narrower than FAO's world limits (altitude and frost)
WARM = {'cashew': (24, 99), 'coconut': (24, 99), 'mango': (20.5, 99), 'pawpaw': (20.5, 99), 'dates': (26, 99), 'pearlmillet': (21, 99), 'greengrams': (20.5, 99),
        'cowpeas': (19.5, 99), 'sesame': (20.5, 99), 'cotton': (21, 99), 'cassava': (19, 99), 'watermelon': (20.5, 99), 'pigeonpeas': (19, 99), 'groundnuts': (19.5, 99),
        'soybeans': (18.5, 26), 'sorghum': (18, 99), 'millet': (17, 27), 'banana': (18, 28), 'passion': (17, 24), 'chilli': (18, 99), 'tomatoes': (17, 28), 'avocado': (15, 23.5),
        'macadamia': (15.5, 22.5), 'coffee': (16, 23), 'tea': (14, 21), 'wheat': (13, 20.5), 'barley': (13, 20), 'potatoes': (12, 20.5), 'peas': (12, 20.5),
        'carrots': (12, 22), 'cabbage': (12, 22), 'kale': (12, 24), 'beans': (15, 25), 'maize': (13, 29)}
DRY = ('sorghum', 'pearlmillet', 'cowpeas', 'greengrams', 'pigeonpeas', 'sesame', 'cotton')   # drought crops: judged on the year's rain
STARTS = (2, 3, 9, 10)            # Kenya plants at the start of the long rains (Mar, Apr) or the short rains (Oct, Nov)
eco = {r['ScientificName']: r for r in csv.DictReader(open(D + '/ecocrop.csv', encoding='latin-1'))}
def need(row):
    r = eco[row]; f = lambda *k: [float(r[x]) for x in k]
    return {'t': f('TMIN', 'TOPMN', 'TOPMX', 'TMAX'), 'r': f('RMIN', 'ROPMN', 'ROPMX', 'RMAX'), 'p': f('PHMIN', 'PHOPMN', 'PHOPMX', 'PHMAX')}
NEED = {k: need(v[1]) for k, v in CROPS.items()}
NEED['sorghum']['r'] = need('Sorghum bicolor var. sweet')['r']     # the plain row stops at 700 mm, though Busia and Siaya grow it with far more
NEED['avocado']['r'] = [660, 1000, 1800, 2500]                     # species row: grafted avocado is grown in wetter Kisii and Nyamira
NEED['greengrams']['r'][0] = 300                                    # KNBS records large green gram crops in Kitui, Makueni and Tharaka-Nithi
def trap(v, q):
    a, b, c, d = q
    if v <= a or v >= d: return 0.0
    return (v - a) / (b - a) if v < b else 1.0 if v <= c else (d - v) / (d - c)
def match(county, key):
    n = NEED[key]; m = CROPS[key][2]; c = clim[county]; ph = trap(soil[county]['phh2o'], n['p'])
    best = None
    for s in STARTS if m else [0]:
        idx = [(s + i) % 12 for i in range(m or 12)]
        rain = sum(c['r']) if key in DRY else sum(c['r'][i] for i in idx); t = sum(c['t'][i] for i in idx) / len(idx)
        T, R = trap(t, n['t']), trap(rain, n['r']); lo, hi = WARM[key] if key in WARM else (0, 99); T = T if lo <= sum(c['t']) / 12 <= hi else 0.0; dry = min(T, ph); wet = min(dry, R)
        early = c['r'][s] + c['r'][(s + 1) % 12] + (40 if s in (2, 3) else 0)          # seeds need rain in the first two months
        # prefer the window that scores best, then the one with the wettest start
        k = (round(wet, 2) if c['r'][s] >= 40 or not m else round(wet, 2) * .8, early)
        if best is None or k > best[0]: best = (k, {'s': round(wet * 100), 'w': round(dry * 100), 'm': s if m else None, 'rain': rain, 't': round(t, 1), 'f': min((T, 'heat'), (R, 'rain'), (ph, 'soil'))[1]})
    return best[1]

ORDER = ['maize', 'beans', 'potatoes', 'sweetpotatoes', 'cassava', 'sorghum', 'millet', 'cowpeas', 'greengrams', 'pigeonpeas']
out = {}
for n in sorted(mp, key=lambda k: mp[k]['name']):
    c = clim[n]; s = soil[n]; fit = {k: match(n, k) for k in CROPS}
    if CO[n][0] != 'Coast':
        for k in ('coconut', 'cashew'):
            if n not in ALSO[k]: fit[k].update(s=0, w=0, f='heat')
    grown = {k: crops24[k][n] for k in ORDER if n in crops24[k] and (crops24[k][n][8] or 0) > 0}
    top = sorted(grown, key=lambda k: -grown[k][8])
    also = [k for k, v in ALSO.items() if n in v]
    # seasons: runs of wet months (60 mm or more; 35 mm in the driest counties)
    cut = 60 if sum(c['r']) > 600 else 35
    wet = [i for i in range(12) if c['r'][i] >= cut]
    ids = [k for k in fit if k not in top[:4] and k not in also]
    alt = [k for k in sorted(ids, key=lambda k: (-fit[k]['s'], -fit[k]['w'])) if fit[k]['s'] >= 50][:6]
    irr = [k for k in sorted(fit, key=lambda k: -fit[k]['w']) if fit[k]['s'] < 40 and fit[k]['w'] >= 65 and CROPS[k][3] in ('veg', 'fruit')][:4]
    best = [k for k in sorted(fit, key=lambda k: (-fit[k]['s'], k not in top, -fit[k]['w'])) if fit[k]['s'] >= 55][:5]
    # solar kit for a 5-tonne cold room: 5 kW of panels at 5.5 sun-hours (WBREDA specification), scaled by the county's
    # darkest month and by how much heat has to be pushed out (inside 8 C, specification day taken as 25 C)
    heat = max(.5, (sum(c['t']) / 12 - 8) / 17); kw = 5 * 5.5 / sun[n]['low'] * heat
    reg, town, mk = CO[n]
    out[mp[n]['id']] = {
        'name': mp[n]['name'], 'region': reg, 'town': town, 'markets': mk.split(','), 'herd': n in HERD,
        't': c['t'], 'r': c['r'], 'dryYear': [rain[n]['loy'], rain[n]['lo']], 'wetYear': [rain[n]['hiy'], rain[n]['hi']], 'wet': wet, 'sun': sun[n],
        'soil': {k: s[k] for k in ('phh2o', 'phlo', 'phhi', 'om', 'clay', 'sand', 'texture')},
        'top': top, 'grown': {k: [round(v) if v is not None else None for v in grown[k]] for k in top}, 'also': also, 'best': best, 'alt': alt, 'irr': irr,
        'fit': {k: [v['s'], v['w'], v['m'], v['f']] for k, v in fit.items()}, 'cold': {'kw': round(kw, 1), 'kwh': round(27.5 * heat, 0)},
    }

m = {}
for r in csv.DictReader(open(D + '/prices.csv', encoding='utf-8')):
    if r['pricetype'] == 'Wholesale' and r['commodity'] in ('Maize', 'Maize (white)', 'Maize (white, dry)'):
        m.setdefault(r['date'][:7], []).append(float(r['price']) * (90 if r['unit'] == 'KG' else 1))
price = {y: [round(st.median(m[f'{y}-{i:02d}'])) if f'{y}-{i:02d}' in m else None for i in range(1, 13)] for y in range(2006, 2027)}
# usual price in each month against that year's average, over complete years only
full = [y for y in price if None not in price[y]]
season = [round(st.median(price[y][i] / (sum(price[y]) / 12) for y in full), 3) for i in range(12)]
# farm value 2024 (KSh billion) / production: KNBS tables 3.2, 3.7, 3.8, 3.10-3.16
kg = {k: round(b * 1e9 / sum(v[9] or 0 for v in crops24[k].values()) / 1000, 1) for k, b in
      {'maize': 153.1, 'beans': 70.4, 'millet': 5.0, 'sorghum': 14.4, 'cowpeas': 4.3, 'greengrams': 9.6, 'pigeonpeas': 3.5, 'potatoes': 72.5, 'sweetpotatoes': 27.3, 'cassava': 33.5}.items()}
data = {'months': MON, 'crops': {**{k: {'name': v[0], 'months': v[2], 'kind': v[3], 'need': NEED[k]} for k, v in CROPS.items()}, **{k: {'name': v} for k, v in OTHER.items()}},
        'counties': out, 'price': price, 'season': season, 'seasonYears': len(full), 'farmKg': kg}
sys.path.insert(0, __file__.rsplit('build.py', 1)[0] or '.'); import picks
picks.clean(data['counties']); picks.choose(data['counties'])
json.dump(data, open(SITE + '/public/assets/education-data.json', 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
json.dump([mp[k] for k in sorted(mp, key=lambda k: mp[k]['name'])], open(SITE + '/config/education-map.json', 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
if len(sys.argv) > 3:
    for i, c in out.items():
        P = lambda ks: ' '.join(f"{k}{c['fit'][k][0]}/{c['fit'][k][1]}@{'' if c['fit'][k][2] is None else MON[c['fit'][k][2]]}" for k in ks if k in c['fit'])
        g = c['grown'].get('maize'); print(f"{i} wet:{','.join(MON[w] for w in c['wet'])} mz:{P(['maize'])} y{round(g[9] / g[8], 1) if g and g[8] else '-'} TOP {','.join(c['top'][:4])} BEST {P(c['best'])} ALT {P(c['alt'])} IRR {P(c['irr'])} {c['cold']}")
    print(season, len(full), kg)
