// Adds historical markers, ghost signs, lookouts, Little Free Libraries and riddles
// to src/data/fountains.json, and writes the grown-up answer key (RIDDLE-ANSWERS.md).
// Run after build.cjs and build-landmarks.cjs (npm run data does all three).
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const outFile = path.join(dir, '..', 'src', 'data', 'fountains.json');
const answersFile = path.join(dir, '..', 'RIDDLE-ANSWERS.md');

const data = JSON.parse(fs.readFileSync(outFile, 'utf8'));
const osm = JSON.parse(fs.readFileSync(path.join(dir, 'extra.json'), 'utf8')).elements.map((e) => ({
  lat: e.lat ?? e.center.lat,
  lng: e.lon ?? e.center.lon,
  t: e.tags,
}));
const signCoords = JSON.parse(fs.readFileSync(path.join(dir, 'sign-coords.json'), 'utf8'));
const known = [...data.fountains, ...data.landmarks];

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dist = (a, b) => {
  const k = Math.PI / 180;
  const x = (b.lng - a.lng) * k * Math.cos(((a.lat + b.lat) / 2) * k);
  const y = (b.lat - a.lat) * k;
  return Math.sqrt(x * x + y * y) * 6371000;
};

function nearestArea(lat, lng) {
  if (lat > 39.122) return 'Northland';
  if (lng < -94.6075) return 'Kansas Side';
  if (lng > -94.46) return 'Independence';
  if (lng > -94.5) return 'East Side';
  let best = null;
  let bd = Infinity;
  for (const f of data.fountains) {
    const d = (f.lat - lat) ** 2 + ((f.lng - lng) * 0.78) ** 2;
    if (d < bd) { bd = d; best = f.area; }
  }
  return best;
}

// Name of the closest named place we already have (for unnamed plaques / lookouts)
let named = [...known];
function nearName(p, max = 900) {
  let best = null;
  let bd = max;
  for (const f of named) {
    const d = dist(p, f);
    if (d < bd) { bd = d; best = f.name; }
  }
  return best;
}

const items = [];
const add = (o) => {
  let id = o.kind.slice(0, 3) + '-' + slug(o.name);
  while (items.some((i) => i.id === id)) id += '-2';
  items.push({ id, ...o, area: o.area || nearestArea(o.lat, o.lng), lat: +o.lat.toFixed(6), lng: +o.lng.toFixed(6) });
};

// ---------------------------------------------------------------- Historical markers
// Left out on purpose: donor/personal plaques, a tavern site, private family cemeteries,
// and a few heavy-history plaques that aren't a fit for a kids' game.
const SKIP = new Set([
  "Miller’s Wood Sports Complex", 'Ashley and Vicki Bernard', 'Jimmy Golden', 'Kinerk Commons',
  'Former Site of Red Crown Tavern and Tourist Cabins', 'Brooking Cemetery', 'Hill Farm and Cemetery',
  'Lynching in America', 'Slavery in Kansas City', 'Union Prison Collapse',
  'Kansas City Metropolitan Crime Commission', 'The Greater Kansas City Restaurant Association',
  'Kansas City Vietnam Veterans Memorial Fountain', // already a fountain pin
  'Scarritt Point', // becomes a lookout
  'Ruth Stocksdale Park',
]);
const MARKER_BLURBS = {
  'Wornall Homestead - Battle of Westport': 'In October 1864 the Battle of Westport, the biggest Civil War battle west of the Mississippi, swept right past this farmhouse.',
  'Battle of Westport Action on the Third Day': 'On the third day of the Battle of Westport (1864), soldiers fought across what is now Loose Park.',
  "McGhee's Charge": 'A cavalry charge thundered across this ground during the Battle of Westport in 1864.',
  'Union Artillery': 'Cannons were lined up here during the Battle of Westport. Imagine the boom!',
  'Confederate Position': 'One side of the Battle of Westport (1864) held this spot.',
  'Union Position': 'The other side of the Battle of Westport (1864) held this spot.',
  'Battle of Westport Union Flanking Movement': 'Soldiers sneaked around the side here to surprise the other army during the Battle of Westport.',
  "Byram's Ford": 'A river crossing on the Big Blue where soldiers fought during the Battle of Westport in 1864.',
  'Bess Truman Birthplace': 'Bess Truman, who grew up to be First Lady of the United States, was born here in 1885.',
  'Truman Boyhood Home': 'Young Harry Truman lived here as a kid, long before he became President.',
  'Truman House': 'Harry and Bess Truman’s home. They called it the "Summer White House."',
  'Town Of Kansas': 'Kansas City started right here, as a little steamboat landing on the Missouri River.',
  'Time Capsule: Thomas G Patterson Plaza': 'Somebody buried a time capsule here! What did they put inside? Read the plaque for clues.',
  'The First Golf Course in Kansas City': 'Kansas City’s very first golf course was right here. Fore!',
  'First Home of the Kansas City Country Club': 'Before it was a park, this was the first home of the Kansas City Country Club.',
  'Kansas City Stock Yards': 'Once one of the biggest cattle markets in the world. That’s why the giant golden bull stands nearby.',
  'Lewis and Clark Memorial': 'Lewis and Clark passed this bluff in 1804 on their way west.',
  'Trolley Tom': 'A plaque about Kansas City’s old trolley cars. Can you find the streetcar today?',
  'Leroy Robert "Satchel" Paige': 'Satchel Paige was one of the greatest pitchers ever. He played for the Kansas City Monarchs.',
  '1827 Log Courthouse': 'A log cabin courthouse from 1827, built when this whole area was the frontier.',
  'Jackson County Marshal\'s House and Jail Museum': 'An old frontier jail you can tour. Frank James was once locked up here.',
  'Pacific House Built 1868': 'A hotel from 1868, built when Kansas City was a rough-and-tumble river town.',
  'Chez Les Canses or "Chouteau\'s"': 'French fur traders set up a trading post near here in the 1820s, before Kansas City existed.',
};
const seen = [];
for (const o of osm) {
  const t = o.t;
  const isMarker = (t.historic === 'memorial' && /plaque|stone|marker/.test(t.memorial || '')) || t.historic === 'marker' || t.tourism === 'information';
  if (!isMarker) continue;
  if (t.memorial === 'grave_stone') continue;
  let name = t.name;
  if (!name || SKIP.has(name)) continue;
  if (seen.some((s) => s.name === name && dist(s, o) < 100)) continue; // duplicate plaques
  seen.push({ name, lat: o.lat, lng: o.lng });
  let blurb = MARKER_BLURBS[name];
  if (name === 'Historical Marker' || name === 'Kansas City' || name === 'National Registry Of Historic Places') {
    const near = nearName(o, 1200);
    name = near ? `Unread plaque near ${near}` : 'Unread plaque';
    blurb = 'Nobody has told us what this one says yet. Go read it and find out!';
  }
  if (!blurb) {
    const txt = t.inscription || t.description;
    blurb = txt && txt.length < 220 && !/Nixon/.test(txt) ? txt.replace(/\.?$/, '.') : `A historical marker about ${name}. Walk up and read the whole story.`;
  }
  add({ kind: 'marker', name, lat: o.lat, lng: o.lng, blurb });
}
// The brand-new Houdini marker (unveiled Sept. 11, 2026), beside the fountain at 10th & Main
add({
  kind: 'marker', name: 'Harry Houdini Marker', lat: 39.10212, lng: -94.58312, approx: true,
  blurb: 'On Sept. 8, 1915, Harry Houdini hung upside down high above this corner and wriggled out of a straitjacket while a huge crowd watched. It was his first-ever suspended straitjacket escape! This marker went up in September 2026.',
});

// ---------------------------------------------------------------- Ghost signs
const SIGNS = [
  ['peck', "Peck's Department Store", '1044 Main St.', "Peck's sold the first big order of dresses for Nell Donnelly in 1916. Those 16 dresses grew into Nelly Don, one of the biggest dress companies in the world!"],
  ['seidens', "Seiden's Furs", '10th St. & Broadway', 'This building is from 1874. Its tall old sign survived a roof collapse in 2021!'],
  ['boss', '"The Boss" (Boss Manufacturing Co.)', '701 Broadway', 'They made work gloves here. Later the building roasted coffee for Folgers, so the whole neighborhood smelled like coffee!'],
  ['ebt', 'Emery, Bird, Thayer Co.', '1601 Walnut St.', 'A warehouse for a giant old department store, built in 1899. Its name is painted across six stories of brick.'],
  ['corrigan', 'Thos. Corrigan Building', '1828 Walnut St.', 'Named for an Irish immigrant who helped start KC’s first streetcar. The streetcar stops right outside today! Look for the name carved in stone.'],
  ['takhoma', '"Why not Takhoma Biscuit?"', 'N. 6th St. & Sandusky Ave., KCK', 'An old ad for biscuits from the Loose-Wiles company. Yes, the same Loose family that Loose Park is named after! Look on the north and south walls.'],
  ['westhaven', 'Westhaven Hotel', 'Broadway near W. 75th St. (Waldo)', 'A little hotel that opened in 1926. Its old name is still painted up on the second floor.'],
  ['linden', 'Linden Pharmacy', 'Westport Rd. & Bell St., Midtown', 'A faded white drugstore sign on the side of a café. Nobody remembers much about the pharmacy. A real mystery!'],
  ['abernathy', 'Abernathy Furniture Co.', 'W. 9th St. & Wyoming St. (West Bottoms)', 'This furniture company was started in 1856, when Kansas wasn’t even a state yet! It might be the oldest ghost sign in town.'],
  ['townley', 'Townley Metal Company', '2nd St. & Walnut St. (River Market)', 'A warehouse from 1895 for a company that sold stoves and tin. Can you read the faded letters?'],
  ['askew', 'Askew Saddlery Co.', '2nd St. & Delaware St. (River Market)', 'They made saddles and harnesses back when everybody got around by horse. Look up!'],
  ['richards', 'Richards & Conover Hardware', '5th St. & Wyandotte St. (River Market)', 'An old hardware company’s name, painted big so wagon drivers could see it from far away.'],
  ['bunting', 'Bunting-Stone Hardware', '2012 Baltimore Ave. (Crossroads)', 'A faded hardware store sign in the Crossroads arts district.'],
];
const unmappedSigns = ['Stowe Hardware (West Bottoms)', 'Liberty Storage Co. (Union Ave., West Bottoms)'];
// Signs we couldn't place exactly also become mysteries (see the SIGNS loop)
for (const [key, name, where, fact] of SIGNS) {
  const c = signCoords[key];
  if (!c) { unmappedSigns.push(name); continue; }
  add({ kind: 'sign', name, lat: c[0], lng: c[1], approx: true, blurb: `${fact} 📍 ${where}`, ...(key === 'linden' ? { area: 'Midtown & Westport' } : {}) });
}

// ---------------------------------------------------------------- Lookouts
named = [...known, ...items];
const ZOO_NAMES = new Set(['Chimpanzee Viewpoint', 'African Plains Viewpoint', 'Gorilla Overlook', 'Elephant Overlook']);
const lookouts = [];
for (const o of osm) {
  if (o.t.tourism !== 'viewpoint') continue;
  const inZoo = o.lat > 38.999 && o.lat < 39.01 && o.lng > -94.531 && o.lng < -94.515;
  let name = o.t.name;
  if (inZoo && !ZOO_NAMES.has(name)) continue;
  if (name === 'Kaw Point') continue; // it's a riddle instead
  if (name && lookouts.some((l) => l.name === name)) continue;
  if (lookouts.some((l) => dist(l, o) < 350)) continue;
  let blurb;
  if (name === 'Scarrit Point') { name = 'Scarritt Point'; blurb = 'A bluff in the Northeast with a big view over the river valley. There’s a history plaque here too.'; }
  else if (inZoo) blurb = 'A lookout inside the Kansas City Zoo (you need a zoo ticket). Who can you spot?';
  else if (name === 'Prairie Observation Deck') blurb = 'Climb up and look out over the tall grass prairie.';
  else if (!name || name === 'Natural Area' || name === 'Lookout Point') {
    const near = nearName(o, 1000);
    name = near ? `Lookout near ${near}` : `Secret lookout #${lookouts.filter((l) => l.name.startsWith('Secret')).length + 1}`;
  }
  blurb = blurb || 'A spot with a great view. Get up here and see how far you can look!';
  lookouts.push({ name, lat: o.lat, lng: o.lng });
  add({ kind: 'lookout', name, lat: o.lat, lng: o.lng, blurb: blurb + ' Finding a lookout clears extra fog.' });
}

// ---------------------------------------------------------------- Little Free Libraries
const libs = [];
for (const o of osm) {
  if (o.t.amenity !== 'public_bookcase') continue;
  if (/elementary|school/i.test(o.t.name || '')) continue; // on school grounds
  if (libs.some((l) => dist(l, o) < 80)) continue;
  libs.push(o);
  const area = nearestArea(o.lat, o.lng);
  const base = o.t.name && !/^Little Free Library/.test(o.t.name) ? `${o.t.name} (Little Free Library)` : `Little Free Library, ${area}`;
  add({
    kind: 'library', name: base, lat: o.lat, lng: o.lng,
    blurb: 'A tiny library on a post. Take a book, leave a book! Bring one from home to swap.',
  });
}

// ---------------------------------------------------------------- Riddles
const RIDDLES = [
  {
    title: 'The Giant Birdies',
    lines: ['A giant played badminton and swung way too hard.', 'Four birdies flew off and came down in a yard.', 'Not a yard with a fence, but a lawn green and wide,', 'In front of a museum with treasures inside.'],
    hint: 'Look for a huge lawn by an art museum on 45th Street.',
    answer: 'Shuttlecocks at the Nelson-Atkins Museum of Art', lat: 39.04454, lng: -94.58125, radius: 300,
    where: '4525 Oak St., on the south lawn',
    fact: 'Artists Claes Oldenburg and Coosje van Bruggen made these giant birdies in 1994. Each one is about 18 feet tall!',
  },
  {
    title: 'The Boat in the Cornfield',
    lines: ['I sank in the river in 1856,', 'with dishes and boots and buttons and bricks.', 'The river moved over, and years later, still,', 'they dug me up from a farmer’s field.'],
    hint: 'Head to the River Market, close to the farmers market stalls.',
    answer: 'Arabia Steamboat Museum', lat: 39.10944, lng: -94.58145, radius: 250,
    where: '400 Grand Blvd., River Market',
    fact: 'The steamboat Arabia was found in 1988 buried 45 feet under a Kansas cornfield, full of treasure from the frontier days.',
  },
  {
    title: 'The Clock in the Grand Hall',
    lines: ['Long ago, a thousand trains came to my doors.', 'My ceiling stands taller than nine stacked floors.', 'A great big clock hangs high in my hall.', 'Find me across from the tallest tower of all.'],
    hint: 'A giant train station right below the WWI Memorial hill.',
    answer: 'Union Station', lat: 39.0847, lng: -94.58405, radius: 250,
    where: '30 W. Pershing Rd.',
    fact: 'Union Station opened in 1914. The ceiling of its Grand Hall is 95 feet high, and Science City is inside!',
  },
  {
    title: 'Books You Can’t Check Out',
    lines: ['My books are so big that no one can read them.', 'Their spines are taller than a grown-up times three.', 'Cars park inside me. Isn’t that weird?', 'I’m the biggest bookshelf you ever did see.'],
    hint: 'Downtown on 10th Street, between Baltimore and Wyandotte, by the big library.',
    answer: 'The Community Bookshelf (Central Library parking garage)', lat: 39.10241, lng: -94.58484, radius: 200,
    where: '10th St. & Wyandotte St.',
    fact: 'The garage is wrapped in giant book spines. Kansas Citians voted on which books to show!',
  },
  {
    title: 'Tuxedo Birds',
    lines: ['We dress up in tuxedos but never go out.', 'We can’t fly at all, but we swim all about.', 'We waddle, we dive, and we love the cold.', 'Find the plaza that’s named for us. (Bring a zoo ticket!)'],
    hint: 'Inside the Kansas City Zoo, in Swope Park.',
    answer: 'Helzberg Penguin Plaza at the Kansas City Zoo & Aquarium', lat: 39.0064, lng: -94.52706, radius: 250,
    where: 'Kansas City Zoo & Aquarium, 6800 Zoo Dr.',
    fact: 'The penguin plaza has king, gentoo and other penguins swimming right in front of you.',
  },
  {
    title: 'The Animal Hospital in the Woods',
    lines: ['Hawks with hurt wings and owls who can’t see,', 'turtles and snakes come here to get free.', 'Some go back home and some stay to say hi.', 'It’s free to come in. Will you stop by?'],
    hint: 'In Swope Park, the biggest park in the city, near the lake.',
    answer: 'Lakeside Nature Center', lat: 38.99518, lng: -94.53205, radius: 300,
    where: '4701 E. Gregory Blvd., Swope Park',
    fact: 'Lakeside Nature Center cares for injured wild animals and is one of the largest wildlife rehab centers in Missouri.',
  },
  {
    title: 'The Biscuit Family’s Roses',
    lines: ['A family that baked biscuits gave the city a park.', 'Their name’s on a ghost sign, if you look hard.', 'In the middle are thousands of roses in rows.', 'Go smell them! Which color do you like the most?'],
    hint: 'The park is named after the Loose family, from the "Takhoma Biscuit" ghost sign.',
    answer: 'The Rose Garden in Loose Park', lat: 39.03374, lng: -94.59525, radius: 250,
    where: 'Loose Park, 51st St. & Wornall Rd.',
    fact: 'Loose Park was given to the city by Ella Loose in memory of her husband Jacob, a co-founder of the Loose-Wiles Biscuit Company.',
  },
  {
    title: 'The Players Who Built Their Own League',
    lines: ['Long ago, some great players weren’t let in the game,', 'so they started their own, right here, and found fame.', 'Satchel threw fastballs, Buck smiled and cheered.', 'Find the museum where they’re remembered each year.'],
    hint: '18th and Vine, the same neighborhood where Kansas City jazz grew up.',
    answer: 'Negro Leagues Baseball Museum', lat: 39.09144, lng: -94.56251, radius: 200,
    where: '1616 E. 18th St.',
    fact: 'The Negro National League was founded in Kansas City in 1920. Buck O’Neil helped build this museum.',
  },
  {
    title: 'The Flame That Never Burns',
    lines: ['I’m a tall stone tower on top of a hill.', 'At night my top glows, it’s steam and light still.', 'Below me’s a museum about a great war,', 'and the best view of downtown that you ever saw.'],
    hint: 'Across the street from Union Station, up the hill.',
    answer: 'Liberty Memorial Tower (National WWI Museum and Memorial)', lat: 39.08068, lng: -94.58608, radius: 300,
    where: '2 Memorial Dr.',
    fact: 'The tower is 217 feet tall. The "flame" on top is really steam lit up with orange lights.',
  },
  {
    title: 'Four Silver Crowns',
    lines: ['Four shiny crowns sit on poles in the sky.', 'Cars zoom on a highway beneath, way down low.', 'Some say they’re hairpins, some say hood ornaments.', 'Look up downtown, and you’ll know where to go.'],
    hint: 'On top of the big convention center downtown, Bartle Hall, near 13th Street.',
    answer: 'Sky Stations on top of Bartle Hall', lat: 39.0975, lng: -94.5878, radius: 450,
    where: 'Bartle Hall, 301 W. 13th St.',
    fact: 'The four sculptures by R.M. Fischer went up in 1994. They were inspired by the Art Deco buildings of 1930s Kansas City.',
  },
  {
    title: 'Where the Rivers Shake Hands',
    lines: ['Two rivers meet here and become just one.', 'In 1804 two explorers camped in the sun.', 'They stayed for three days and wrote in their book.', 'Stand where the water joins up and take a look.'],
    hint: 'On the Kansas side, where the Kansas (Kaw) River flows into the Missouri.',
    answer: 'Kaw Point Park', lat: 39.116, lng: -94.6101, radius: 300,
    where: '1403 Fairfax Trafficway, Kansas City, Kansas',
    fact: 'Lewis and Clark camped at Kaw Point in June 1804. There’s a great view of the downtown skyline from here.',
  },
];
const encode = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64');
const riddles = RIDDLES.map((r) => ({
  id: 'rid-' + slug(r.title),
  title: r.title,
  lines: r.lines,
  hint: r.hint,
  // The answer is base64-wrapped so it isn't sitting in plain sight for curious kids.
  secret: encode({ answer: r.answer, lat: r.lat, lng: r.lng, radius: r.radius, where: r.where, fact: r.fact, area: nearestArea(r.lat, r.lng) }),
}));

// ---------------------------------------------------------------- Answer key
let md = '# Fountain Hop KC: Riddle Answer Key 🤫\n\nFor grown-ups only! Kids, no peeking.\n\n';
md += 'To solve a riddle in the app, go to the place and tap "Is it here?". You get the star if you are within the radius listed below.\n\n';
RIDDLES.forEach((r, i) => {
  md += `## ${i + 1}. ${r.title}\n\n> ${r.lines.join('  \n> ')}\n\n`;
  md += `- **Hint:** ${r.hint}\n- **Answer:** ${r.answer}\n- **Where:** ${r.where} ([map](https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}))\n`;
  md += `- **Check-in radius:** ${Math.round(r.radius * 3.281)} ft\n- **Fun fact:** ${r.fact}\n\n`;
});
fs.writeFileSync(answersFile, md);

// Tidy names: fix OSM typos, and number any names that repeat (#1, #2, ...)
for (const i of items) i.name = i.name.replace(/RIver/g, 'River').replace(/MIssouri/g, 'Missouri');
const counts = {};
for (const i of items) counts[i.name] = (counts[i.name] || 0) + 1;
const nth = {};
for (const i of items) if (counts[i.name] > 1) { nth[i.name] = (nth[i.name] || 0) + 1; i.name = `${i.name} #${nth[i.name]}`; }

data.extras = items;
data.unmappedExtras = unmappedSigns.map((name) => ({ name, kind: 'sign' }));
data.riddles = riddles;
fs.writeFileSync(outFile, JSON.stringify(data, null, 2));
const by = items.reduce((m, i) => ((m[i.kind] = (m[i.kind] || 0) + 1), m), {});
console.log('extras', by, 'unmapped signs', unmappedSigns.length, 'riddles', riddles.length);
