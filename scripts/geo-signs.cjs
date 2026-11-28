// One-off helper: find coordinates for ghost signs via OSM street intersections / addresses.
// Writes scripts/sign-coords.json. Run: node scripts/geo-signs.cjs
const fs = require('fs');
const path = require('path');
const BBOX = '(38.95,-94.70,39.15,-94.50)';

const INTERSECTIONS = {






  'westhaven': ['^(West )?75th Street$', '^Broadway( Boulevard)?$'],


  'townley': ['^(West )?2nd Street$', '^Walnut Street$'],
  'askew': ['^((West|East) )?2nd Street$', '^Delaware Street$'],
  'richards': ['^(West )?5th Street$', '^Wyandotte Street$'],

};

async function overpass(q) {
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'fountain-map-builder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(q),
  });
  return (await res.json()).elements;
}

(async () => {
  const file = path.join(__dirname, 'sign-coords.json');
  const out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const [key, [a, b]] of Object.entries(INTERSECTIONS)) {
    const q = `[out:json][timeout:60];way["highway"]["name"~"${a}"]${BBOX}->.a;way["highway"]["name"~"${b}"]${BBOX}->.b;node(w.a)(w.b);out;`;
    try {
      let els;
      for (let i = 0; i < 4 && !els; i++) { try { els = await overpass(q); } catch { await new Promise((r) => setTimeout(r, 4000)); } }
      if (!els) throw new Error('server busy');
      if (!els.length) { console.log(key, 'NO MATCH'); continue; }
      const lat = els.reduce((s, e) => s + e.lat, 0) / els.length;
      const lng = els.reduce((s, e) => s + e.lon, 0) / els.length;
      out[key] = [+lat.toFixed(6), +lng.toFixed(6)];
      console.log(key, out[key], els.length, 'nodes');
    } catch (e) {
      console.log(key, 'ERR', e.message);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
})();
