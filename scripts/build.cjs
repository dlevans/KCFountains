// Builds F:/Website/KCFountains/src/data/fountains.json from OSM coords + Commons photos + Wikipedia list
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const photos = JSON.parse(fs.readFileSync(path.join(dir, 'photos.json'), 'utf8'));
const wikitext = JSON.parse(fs.readFileSync(path.join(dir, 'list.json'), 'utf8')).parse.wikitext;

// [name, lat, lng, area, blurb, commonsFile?, approx?]
const F = [
  ['J.C. Nichols Memorial Fountain', 39.04262, -94.58754, 'Country Club Plaza', 'The big one. Four horsemen (said to be the Mississippi, Volga, Seine and Rhine) plus kids riding dolphins. Made in France in 1910 and set up here in 1960.', 'JC Nichols Fountain by Henri-Léon Gréber Kansas City.jpg'],
  ['Fountain of Bacchus', 39.04203, -94.58887, 'Country Club Plaza', 'The god of wine, cast from about 10,000 lbs of lead. Hard to miss on 47th Street.', 'Fountain of Bacchus Kansas City MO.jpg'],
  ['Neptune Fountain', 39.04244, -94.59047, 'Country Club Plaza', 'The sea god and his horses, at 47th & Wornall.', 'Neptune Fountain Kansas City MO.jpg'],
  ['Mermaid Fountain', 39.04108, -94.59148, 'Country Club Plaza', 'Also called the Sea Sirens, at Nichols Road & Broadway.', 'Sea Sirens Fountain Kansas City MO.jpg'],
  ['Boy and Frog', 39.04152, -94.59066, 'Country Club Plaza', 'A little bronze boy and his frog, by Raffaello Romanelli of Florence.', 'Boy and Frog fountain by Raffaello Romanelli.jpg'],
  ['Allen Memorial Fountain', 39.04147, -94.59103, 'Country Club Plaza', 'A Plaza corner classic. Bring a coin.', 'Kansas City, Missouri - Country Club Plaza - Allen Memorial - panoramio.jpg'],
  ['Pool of the Four Fauns', 39.04143, -94.59131, 'Country Club Plaza', 'Four playful fauns spitting water at each other.'],
  ['Seville Light Fountain', 39.04238, -94.58822, 'Country Club Plaza', 'Tiled and Spanish-flavored, like the Plaza itself.'],
  ['Diana and Cherubs', 39.03963, -94.59196, 'Country Club Plaza', 'The goddess of the hunt with cherubs, at Ward Parkway & Wornall.', 'Diana and Cherubs Fountain Kansas City MO.jpg'],
  ['Pomona Fountain', 39.0408, -94.5888, 'Country Club Plaza', 'The goddess of orchards, by Donatello Gabbrielli, near Ward Parkway & Broadway.', 'Pomona Fountain by Donatello Gabbrielli Kansas City MO.jpg', true],
  ['Brush Creek Fountains', 39.0404, -94.5900, 'Country Club Plaza', 'Jets of water shooting up out of Brush Creek along Ward Parkway.', 'Fountains in Brush Creek Kansas City MO.jpg', true],
  ['William Volker Memorial Fountain', 39.03880, -94.58129, 'Country Club Plaza', "Carl Milles' last sculptures: St. Martin on horseback, two angels (one wearing a wristwatch!) and a sneaky little demon.", 'Volker Fountain Waterfall Kansas City MO.jpg'],

  ['Adam and Eve Fountains', 39.03397, -94.59419, 'Loose Park & Ward Parkway', 'A matched pair of fountains in Jacob L. Loose Park.'],
  ['Laura Conyers Smith Fountain', 39.03373, -94.59534, 'Loose Park & Ward Parkway', 'Right in the middle of the Loose Park Rose Garden. Best in June.', 'Loose Park Rose Garden.jpg'],
  ['Meyer Circle Sea Horse Fountain', 39.01282, -94.60233, 'Loose Park & Ward Parkway', 'A 17th-century Venetian sea horse sculpture in a roundabout on Ward Parkway.', 'Meyer Circle Fountain Kansas City MO.jpg'],
  ['Ward Parkway Mirror Pool', 39.01599, -94.60215, 'Loose Park & Ward Parkway', 'A long, calm reflecting pool in the Ward Parkway median.'],
  ['Romany Fountain', 39.00246, -94.60304, 'Loose Park & Ward Parkway', 'A quiet neighborhood fountain off Ward Parkway.'],
  ['Sixty-Ninth Street Fountain', 39.00527, -94.60286, 'Loose Park & Ward Parkway', 'Ward Parkway at 69th Street.'],
  ['Belinder Court Fountain', 39.01226, -94.61654, 'Loose Park & Ward Parkway', 'A tucked-away fountain right at the state line.'],
  ['Westwood Park Fountain', 39.03736, -94.60210, 'Kansas Side', 'Just over the line in Westwood, Kansas.'],

  ['Armour Center Fountain', 39.00359, -94.59222, 'Brookside & South', 'A Brookside neighborhood favorite.', 'Armour Center Fountain.jpg'],
  ['Armour Green Fountain', 39.00299, -94.58624, 'Brookside & South', 'On the green median along Armour Boulevard.'],
  ['Romanelli Gardens Fountain', 39.00356, -94.59436, 'Brookside & South', 'Named for the Romanelli family of Florentine sculptors.'],
  ['Harold D. Rice Fountain', 38.99747, -94.56479, 'Brookside & South', 'A south Kansas City neighborhood fountain.'],
  ['Marlborough Plaza Fountain', 38.98407, -94.56667, 'Brookside & South', 'The centerpiece of the Marlborough neighborhood.'],

  ['Thomas H. Swope Memorial Fountain', 39.00332, -94.51724, 'Swope Park', 'Honors the man who gave the city Swope Park, one of the biggest city parks in the country.'],
  ['Delbert J. Haff Circle Fountain', 39.00751, -94.54422, 'Swope Park', 'At the Meyer Boulevard entrance to Swope Park, with sculpture by Jorgen Dreyer.'],
  ['Martha & Jack Steadman Fountain', 39.00744, -94.53343, 'Swope Park', 'Near the Kansas City Zoo. Good stop before or after a zoo trip.'],
  ['Shirley Bush Helzberg Garden of the Stars', 39.00727, -94.53183, 'Swope Park', 'A garden and fountain by Starlight Theatre.'],

  ['Henry Wollman Bloch Fountain', 39.08384, -94.58493, 'Union Station & Crown Center', 'The big dancing-water fountain in front of Union Station.', 'Henry Wollman Bloch Fountain Kansas City MO.jpg'],
  ['Crown Center Square Fountain', 39.08277, -94.58149, 'Union Station & Crown Center', 'Synchronized "dancing waters" with jets up to 60 ft. Kids run through it all summer.', 'Crown Center Square Fountain Kansas City MO.jpg'],
  ['Liberty Memorial North Fountains', 39.08150, -94.58581, 'Union Station & Crown Center', 'Below the WWI Memorial, looking out at Union Station and downtown.', 'Fountain at Liberty Memorial Kansas City MO.jpg'],
  ['Liberty Memorial South Fountain', 39.08043, -94.58616, 'Union Station & Crown Center', 'On the quieter back side of the National WWI Museum.'],

  ['Ilus W. Davis Civic Mall Fountain', 39.10172, -94.57783, 'Downtown', 'In the long civic park between City Hall and the courthouse.'],
  ['Sea Horse Fountain at City Hall', 39.1003, -94.5786, 'Downtown', 'Hippocamps and dolphins outside City Hall.', 'Hippocamp and Dolphins Kansas City-City Hall.jpg', true],
  ['Muse of the Missouri', 39.10407, -94.58311, 'Downtown', 'A bronze river goddess at 9th & Main, by Wheeler Williams.'],
  ['Kemper Memorial Fountain', 39.10218, -94.58324, 'Downtown', 'William T. & Charlotte Kemper Memorial, in the heart of downtown.'],
  ['UMB Waterpad Fountain', 39.10146, -94.58155, 'Downtown', 'A modern downtown water feature.'],
  ['Barney Allis Plaza Fountain', 39.0998, -94.5853, 'Downtown', 'In the plaza across from the Municipal Auditorium.', null, true],
  ["Women's Leadership Fountain", 39.1036, -94.5664, 'Downtown', 'The oldest fountain in the city, designed by George Kessler in 1898 at 9th & the Paseo.', null, true],

  ['Firefighters Fountain', 39.07151, -94.59113, 'Midtown & Westport', "Honors KC's firefighters, at 31st & Broadway.", 'Firefighters Fountain Kansas City MO.jpg'],
  ['Vietnam Veterans Memorial Fountain', 39.05008, -94.58799, 'Midtown & Westport', 'A series of pools at Broadway & 41st in Westport.', 'Kansas City Vietnam Veterans Memorial Fountain.jpg'],
  ['Eagle Scout Memorial Fountain', 39.0567, -94.5795, 'Midtown & Westport', "Its sculpture came from New York's old Penn Station when it was torn down.", 'Eagle Scout Memorial Fountain Kansas City MO.jpg'],
  ['Bernard Powell Memorial Fountain', 39.07532, -94.55746, 'Midtown & Westport', 'Dedicated in 1988, with a bronze sculpture added in 1991.'],

  ['Northeast Concourse Fountain', 39.11257, -94.54501, 'Northeast', 'On St. John Ave. along the bluffs, with great views.', 'Northeast Concourse Fountain Kansas City MO.jpg'],
  ['American Legion Fountain at Budd Park', 39.11089, -94.52563, 'Northeast', 'A memorial fountain in historic Budd Park.'],
  ['Carl J. DiCapo Fountain', 39.11880, -94.53186, 'Northeast', 'Named for a longtime Northeast KC civic leader.'],

  ['Spirit of the Northland Fountain', 39.18078, -94.57576, 'Northland', 'The big Northland Fountain at Oak Trafficway & Vivion Road.', 'Northland Fountain Kansas City MO.jpg'],
  ["Children's Fountain", 39.15165, -94.58025, 'Northland', "Six bronze kids playing in the water, by Tom Corbin, at North Oak & Burlington."],
  ['Central Park Fountain', 39.22117, -94.57136, 'Northland', 'In Gladstone\'s Central Park.'],
  ['Linden Square Fountain', 39.22115, -94.57271, 'Northland', "Gladstone's town square fountain."],
  ['Sunken Fountain', 39.17405, -94.48852, 'Northland', 'A lesser-known Northland find.'],
  ['Barnes Memorial Fountain', 39.24531, -94.41048, 'Northland', 'Out in Liberty, Missouri.'],

  ['Water Spectacular at Kauffman Stadium', 39.051364, -94.480608, 'East Side', 'The famous outfield fountains at Royals games. You need a ticket for this one.', 'The fountains at Kauffman Stadium, right before fireworks. (5321477651).jpg'],
  ['Eubank Memorial Fountain', 39.01572, -94.46323, 'East Side', 'Out in Raytown.'],

  ['Dwight D. Eisenhower Fountain', 39.12640, -94.82407, 'Kansas Side', 'Over on the Kansas side.'],
];

const photoByTitle = Object.fromEntries(photos.map(p => [p.title.replace(/^File:/, ''), p]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const fountains = F.map(([name, lat, lng, area, blurb, file, approx]) => {
  const o = { id: slug(name), name, lat, lng, area, blurb };
  if (approx) o.approx = true;
  if (file) {
    const p = photoByTitle[file];
    if (!p) throw new Error('missing photo ' + file);
    o.photo = {
      src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=640`,
      credit: p.artist.replace(/^User:?/, '').replace(/ on en\.wikipedia/, ''),
      license: p.license,
      page: p.page,
    };
  }
  return o;
});

// Wikipedia list -> "still hunting" list (names not yet mapped)
const listNames = [...wikitext.matchAll(/^\*(.+)$/gm)]
  .map(m => m[1].replace(/<ref.*$/, '').replace(/\[\[([^|\]]+\|)?([^\]]+)\]\]/g, '$2').replace(/, sculpture by.*/, '').trim())
  .filter(n => n && !/^\{\{/.test(n) && !/^\[http/.test(n));
const STOP = new Set(['fountain', 'fountains', 'memorial', 'the', 'at', 'park', 'and', 'of', '&', 'a', 'kansas', 'city']);
const words = s => slug(s).split('-').filter(w => w && !STOP.has(w));
const mappedWords = fountains.map(f => new Set(words(f.name)));
const extraMapped = ['Northland Fountain', 'Mill Creek Park Fountain', 'Loose Park Rose Garden Fountain', 'Water Spectacular', 'Delbert J. Haff Fountains', 'Diana', 'Northeast Concourse', 'Liberty Memorial Fountain', 'Adam and Eve at Jacob L. Loose Park', 'Ilus Davis Civic Mall Fountain', 'Sea Horse Fountain at City Hall', 'Wm.T. & Charlotte Kemper Memorial', 'Women\'s Leadership', 'William Volker Memorial', 'Vietnam Veterans Fountain', 'Henry Wollman Bloch Memorial Fountain', 'Martha & Jack Steadman Fountain', 'Meyer Circle Sea Horse Fountain', 'Muse of the Missouri', 'Crown Center', 'Brush Creek Fountains', 'Four Fauns Fountain', 'Boy and Frog Fountain', 'Ward Parkway Mirror Pool Fountain', 'Sixty-Ninth St. Fountain'];
const unmapped = listNames.filter(n => {
  if (extraMapped.includes(n)) return false;
  const w = words(n);
  if (!w.length) return true;
  return !mappedWords.some(set => w.every(x => set.has(x)));
}).filter(n => !/\(closed\)/.test(n));

const outDir = 'F:/Website/KCFountains/src/data';
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'fountains.json'), JSON.stringify({ fountains, unmapped }, null, 2));
console.log('mapped', fountains.length, 'with photos', fountains.filter(f => f.photo).length, 'unmapped', unmapped.length);
console.log(unmapped.join(' | '));
