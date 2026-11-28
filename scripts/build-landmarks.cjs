// Adds sculptures & monuments (City of Fountains Foundation list) to src/data/fountains.json.
// Coordinates come from OpenStreetMap (art.json). Run after build.cjs.
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const outFile = path.join(dir, '..', 'src', 'data', 'fountains.json');

const data = JSON.parse(fs.readFileSync(outFile, 'utf8'));
const names = fs.readFileSync(path.join(dir, 'landmark-names.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
const osm = JSON.parse(fs.readFileSync(path.join(dir, 'art.json'), 'utf8')).elements
  .filter((e) => e.tags && e.tags.name)
  .map((e) => ({ name: e.tags.name, lat: e.lat ?? e.center.lat, lng: e.lon ?? e.center.lon, tags: e.tags }));

// list name -> [OSM name, optional lat to pick between duplicates]. Checked by hand.
const MATCH = {
  'A Great Place to Land': ['A Great Place to Land'],
  'Abraham Lincoln and his son, Tad': ['Abraham Lincoln'],
  'Alfred Benjamin Memorial': ['Alfred Benjamin Memorial'],
  'American Legion Memorial II': ['American Legion Memorial II'],
  'Andrew Drumm': ['Andrew Drumm'],
  'Andrew Jackson': ['Andrew Jackson', 39.0925],
  'General Andrew Jackson': ['Andrew Jackson', 39.0996],
  'Bellerophon Taming Pegasus: Large Version': ['Bellerophon Taming Pegasus: Large Version'],
  Blackbird: ['Blackbird'],
  'Bull Wall': ['Bull Wall'],
  'Cantilever Drum': ['Cantilever Drum'],
  'Chinese Warriors': ['Chinese Warriors'],
  'City Employees Memorial': ["City Employees' Memorial"],
  'Cloud Gate': ['Cloud Gate'],
  'Constrained Chaos': ['Constrained Chaos'],
  'Corps of Discovery': ['Corps of Discovery'],
  'Crying Giant': ['Crying Giant'],
  'Divine Mercy': ['Divine Mercy Statue'],
  'Embracing Heart': ['Embracing Heart'],
  'Ewing and Muriel Kauffman': ['Ewing and Muriel Kauffman', 39.0524],
  'Fitzsimons-Battenfeld Monument': ['Fitzsimons-Battenfeld Monument'],
  'Lt. William Fitzsimons, MD': ['William T. Fitzsimons Memorial'],
  'George Washington Memorial': ['George Washington Memorial'],
  'Granada Light': ['Granada Light'],
  'Green Wings': ['Green Wings'],
  'Harry S. Truman': ['Harry S Truman', 39.0925],
  'James Bridger Tombstone': ['Jim Bridger Monument'],
  'Jim Bridger': ['James Bridger'],
  'James Pendergast Memorial': ['James Pendergast'],
  'Large Interior Form': ['Large Interior Form'],
  'Major Murray Davis Memorial': ['Major Murray Davis Memorial'],
  'Married Love': ['Married Love'],
  Massasoit: ['Massasoit'],
  Mercury: ['Mercury'],
  'Monkey Business': ['Monkey Business'],
  'New Friends': ['New Friends'],
  'Out to Lunch': ['Out to Lunch'],
  Pegasus: ['Pegasus'],
  'Pierced Sky': ['Pierced Sky'],
  'Pioneer Mother': ['Pioneer Mother'],
  'Quiet Talk': ['Quiet Talk'],
  'Rosedale World War I Memorial Arch': ['Rosedale World War I Memorial Arch'],
  Ruth: ['Ruth'],
  'Salvatore Grisafe Memorial': ['Salvatore Grisafe Memorial'],
  'Santa Maria Light': ['Santa Maria Light'],
  'Sending Love aka Skywalk Memorial Sculpture': ['Sending Love'],
  'Shim, Sham, Shimmy': ['Shim Sham Shimmy'],
  Shiva: ['Shiva'],
  'Sleeping Child': ['Sleeping Child'],
  Spider: ['Spider'],
  'The Bill of Rights': ['Bill Of Rights Monument'],
  'The Boy Scout': ['The Boy Scout by Robert Tait McKenzie'],
  'The Eagle': ['The Eagle'],
  'The Hereford Bull': ['The Hereford Bull'],
  'The Hiker': ['The Hiker'],
  'The Needle': ['The Needle'],
  'The Pioneers': ['The Pioneers'],
  'The Scout': ['The Scout'],
  'The Thinker': ['The Thinker'],
  'The Wagon Master': ['The Wagon Master'],
  'Thomas Hart Benton': ['Sen. Thomas Hart Benton Memorial'],
  'Trails West': ['Three Trails West'],
  'Transformed Flower': ['Transformed Flower'],
  'Triple Crown': ['Triple Crown'],
  'Venetian Relief': ['Venetian Relief'],
};
const SAME_AS = { 'Wagon Master Dick Williams': 'The Wagon Master' }; // same piece listed twice

// Friendlier display names
const DISPLAY = {
  'Bird Lives aka Charlie Parker Memorial': 'Bird Lives (Charlie Parker Memorial)',
  'Sending Love aka Skywalk Memorial Sculpture': 'Sending Love (Skywalk Memorial)',
  'Bellerophon Taming Pegasus: Large Version': 'Bellerophon Taming Pegasus',
};

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const SPOTLIGHT = {
  'Crying Giant': "Tom Otterness' giant, mid-sob, outside the Kemper Museum.",
  Spider: "Louise Bourgeois' huge bronze spider. Not for arachnophobes.",
  'The Scout': 'A Sioux scout on horseback, gazing over the whole city from Penn Valley Park. Best view in town.',
  'Married Love': 'Winston and Clementine Churchill, holding hands on the Plaza.',
  'Corps of Discovery': 'Lewis, Clark, York, Sacagawea and Seaman the dog, looking out over the rivers from Case Park.',
  'The Thinker': "One of Rodin's famous Thinkers, outside the Nelson-Atkins.",
  'Pioneer Mother': 'A pioneer mother on horseback, by A. Phimister Proctor, in Penn Valley Park.',
  'The Hiker': 'A Spanish-American War soldier, in Penn Valley Park.',
  'The Wagon Master': 'Honoring the wagon masters who led settlers down the Santa Fe Trail.',
  'The Hereford Bull': 'A giant golden bull on a pylon in the West Bottoms, a nod to the old stockyards.',
  Shiva: 'A swirling Alexander Calder mobile-stabile.',
};

function nearestArea(lat, lng) {
  if (lat > 39.122) return 'Northland';
  if (lng < -94.6075) return 'Kansas Side';
  if (lng > -94.5) return 'East Side';
  let best = null;
  let bd = Infinity;
  for (const f of data.fountains) {
    const d = (f.lat - lat) ** 2 + ((f.lng - lng) * 0.78) ** 2;
    if (d < bd) { bd = d; best = f.area; }
  }
  return best;
}

function blurb(listName, t) {
  if (SPOTLIGHT[listName]) return SPOTLIGHT[listName];
  if (t.description && t.description.length < 200) return t.description.replace(/\.?$/, '.');
  const type = t.artwork_type || (t.historic === 'memorial' ? (t.memorial && t.memorial !== 'yes' ? t.memorial : 'memorial') : t.historic) || 'sculpture';
  let s = `A ${type.replace(/_/g, ' ')}`;
  if (t.artist_name) s += ` by ${t.artist_name}`;
  if (t.start_date) s += ` (${t.start_date.slice(0, 4)})`;
  if (t.material) s += `, made of ${t.material}`;
  if (!t.artist_name && !t.start_date && !t.material) return s + " on the City of Fountains Foundation's list of KC sculptures & monuments.";
  return s + '.';
}

const landmarks = [];
const unmappedLandmarks = [];
for (const n of names) {
  if (SAME_AS[n]) continue;
  const m = MATCH[n];
  if (!m) { unmappedLandmarks.push(DISPLAY[n] || n); continue; }
  const cands = osm.filter((o) => o.name === m[0]);
  if (!cands.length) throw new Error('No OSM match for ' + n);
  const o = m[1] ? cands.reduce((a, b) => (Math.abs(a.lat - m[1]) < Math.abs(b.lat - m[1]) ? a : b)) : cands[0];
  const name = DISPLAY[n] || n;
  landmarks.push({
    id: 'lm-' + slug(name), name, kind: 'landmark',
    lat: +o.lat.toFixed(6), lng: +o.lng.toFixed(6),
    area: nearestArea(o.lat, o.lng),
    blurb: blurb(n, o.tags),
  });
}

data.fountains = data.fountains.filter((f) => f.kind !== 'landmark').map((f) => ({ kind: 'fountain', ...f }));
data.landmarks = landmarks;
data.unmappedLandmarks = unmappedLandmarks;
fs.writeFileSync(outFile, JSON.stringify(data, null, 2));
console.log('landmarks mapped', landmarks.length, 'uncharted', unmappedLandmarks.length);
