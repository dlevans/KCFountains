// ---------- Old frontier treasure map ----------
// Parchment, inked shorelines, hatched woods. Roads are faint dashed trails and hidden by default.
const SRC = 'https://tiles.openfreemap.org/planet';
const ATTR =
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

const C = {
  bg: '#ead6a8', park: '#c9c48a', wood: '#b9b97a', grass: '#ddcb94',
  water: '#a7c2b3', waterInk: '#5e4a30', building: '#d9bf8a', buildingLine: '#a88a5a',
  trail: '#7a4f2a', label: '#4e2f16', halo: '#f1e2b8', waterLabel: '#365a52',
};

const lin = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];

export function frontierStyle(roads) {
  const vis = roads ? 'visible' : 'none';
  const trail = (id, classes, width, dash, opacity, minzoom) => ({
    id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
    filter: ['all', ['match', ['get', 'class'], classes, true, false], ['!=', ['get', 'brunnel'], 'tunnel']],
    layout: { visibility: vis, 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': C.trail, 'line-width': width, 'line-dasharray': dash, 'line-opacity': opacity },
  });

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: SRC, attribution: ATTR } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': C.bg } },
      { id: 'grass', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'farmland'], true, false], paint: { 'fill-color': C.grass, 'fill-opacity': 0.5 } },
      { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': C.wood, 'fill-opacity': 0.55 } },
      { id: 'wood-hatch', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-pattern': 'hatch' } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park, 'fill-opacity': 0.6 } },
      { id: 'park-hatch', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-pattern': 'hatch' } },
      { id: 'park-outline', type: 'line', source: 'omt', 'source-layer': 'park', minzoom: 11, paint: { 'line-color': '#7d6a3c', 'line-width': 1.2, 'line-dasharray': [2, 2] } },
      // old-map shoreline: a wide faded wash, then a crisp ink edge
      { id: 'water-wash', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': '#7fa595', 'line-width': lin(8, 4, 16, 16), 'line-opacity': 0.35, 'line-blur': 4 } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#6f8f84', 'line-width': lin(9, 0.8, 16, 4) } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water } },
      { id: 'water-ink', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': C.waterInk, 'line-width': lin(8, 0.6, 16, 1.8), 'line-opacity': 0.8 } },
      {
        id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 15,
        layout: { visibility: vis },
        paint: { 'fill-color': C.building, 'fill-outline-color': C.buildingLine, 'fill-opacity': 0.6 },
      },
      trail('trail-minor', ['minor', 'service'], lin(12, 0.4, 16, 1.6, 18, 3), [3, 2], 0.45, 12),
      trail('trail-mid', ['secondary', 'tertiary'], lin(10, 0.6, 16, 2.2, 18, 4), [4, 2], 0.6, 10),
      trail('trail-major', ['primary', 'trunk'], lin(8, 0.8, 16, 2.8, 18, 5), [5, 2], 0.75, 8),
      trail('trail-motorway', ['motorway'], lin(6, 1, 16, 3.5, 18, 6), [6, 1.5], 0.85, 6),
      {
        id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10,
        filter: ['==', ['get', 'class'], 'rail'], layout: { visibility: vis },
        paint: { 'line-color': C.trail, 'line-width': lin(10, 2, 16, 5), 'line-dasharray': [0.3, 1.2], 'line-opacity': 0.6 },
      },
      {
        id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false],
        layout: { visibility: vis, 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'symbol-placement': 'line', 'text-size': 11 },
        paint: { 'text-color': '#6b4a2b', 'text-halo-color': C.halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'waterway', minzoom: 10,
        filter: ['==', ['get', 'class'], 'river'],
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'symbol-placement': 'line', 'text-size': lin(10, 12, 15, 17), 'text-letter-spacing': 0.35, 'symbol-spacing': 400 },
        paint: { 'text-color': C.waterLabel, 'text-halo-color': C.halo, 'text-halo-width': 1.2 },
      },
      {
        id: 'park-label', type: 'symbol', source: 'omt', 'source-layer': 'park', minzoom: 13,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-max-width': 7 },
        paint: { 'text-color': '#55602e', 'text-halo-color': C.halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11.5,
        filter: ['match', ['get', 'class'], ['neighbourhood', 'suburb', 'quarter'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': lin(11, 11, 15, 15), 'text-letter-spacing': 0.15, 'text-max-width': 8 },
        paint: { 'text-color': C.label, 'text-opacity': 0.75, 'text-halo-color': C.halo, 'text-halo-width': 2 },
      },
      {
        id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: ['match', ['get', 'class'], ['city', 'town', 'village'], true, false],
        layout: {
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-transform': 'uppercase',
          'text-size': ['match', ['get', 'class'], 'city', 21, 'town', 14, 12], 'text-letter-spacing': 0.3,
        },
        paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 2.5 },
      },
    ],
  };
}

// Pen-hatching pattern for parks and woods, drawn on a canvas so no sprite sheet is needed
export function makeHatch() {
  const size = 10;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.strokeStyle = 'rgba(85, 96, 46, 0.55)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(0, size);
  g.lineTo(size, 0);
  g.moveTo(-size / 2, size / 2);
  g.lineTo(size / 2, -size / 2);
  g.moveTo(size / 2, size * 1.5);
  g.lineTo(size * 1.5, size / 2);
  g.stroke();
  return g.getImageData(0, 0, size, size);
}
