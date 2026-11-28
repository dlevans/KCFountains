import { frontierStyle } from './frontierStyle.js';
// Hand-painted cartoon map styles on top of free OpenFreeMap vector tiles (no API key)
const THEMES = {
  storybook: {
    bg: '#f7ecd2', residential: '#f3e2c0', park: '#a8dc8a', wood: '#8fcf7a', grass: '#bfe6a0',
    water: '#7fd3e6', waterLine: '#58bcd4', building: '#f5c9a6', buildingLine: '#d79d78',
    casing: '#5a4570', softCasing: '#d9bf94', motorway: '#ffd25e', primary: '#fff3cf', minor: '#fffaf0', path: '#d9b98c',
    rail: '#9a87ad', label: '#4a3660', halo: '#fff8e8', waterLabel: '#2a7d93', school: '#f9d9d9', hospital: '#fbd3dc',
  },
  sunny: {
    bg: '#fff4c9', residential: '#ffe8b0', park: '#7ed67a', wood: '#5cc56a', grass: '#a6e58c',
    water: '#5cc8f0', waterLine: '#3bb0e0', building: '#ffb59a', buildingLine: '#e6896b',
    casing: '#3d2c4f', softCasing: '#e6c98f', motorway: '#ff8a5c', primary: '#ffffff', minor: '#ffffff', path: '#e0b070',
    rail: '#8e7aa8', label: '#3d2c4f', halo: '#ffffff', waterLabel: '#1c6f9c', school: '#ffd6e0', hospital: '#ffd0d8',
  },
};

const FONT_BOLD = ['Noto Sans Bold'];
const FONT_REG = ['Noto Sans Regular'];

const z = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];

export function buildStyle(theme = 'frontier', { roads = false } = {}) {
  if (theme === 'frontier') return frontierStyle(roads);
  const c = THEMES[theme];
  const vis = roads ? 'visible' : 'none';
  const roadClass = (classes) => ['match', ['get', 'class'], classes, true, false];
  const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];

  const road = (id, classes, color, widths, casingExtra = 3, minzoom = 5, casingColor = c.casing) => [
    {
      id: `${id}-casing`, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: ['all', roadClass(classes), notTunnel],
      layout: { 'line-cap': 'round', 'line-join': 'round', visibility: vis },
      paint: { 'line-color': casingColor, 'line-width': z(...widths.flatMap(([zz, w], i) => [zz, w + (i ? casingExtra : 1)])) },
    },
    {
      id, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom,
      filter: ['all', roadClass(classes), notTunnel],
      layout: { 'line-cap': 'round', 'line-join': 'round', visibility: vis },
      paint: { 'line-color': color, 'line-width': z(...widths.flat()) },
    },
  ];

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution:
          '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
      },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': c.bg } },
      { id: 'residential', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood'], true, false], paint: { 'fill-color': c.residential, 'fill-opacity': 0.7 } },
      { id: 'school', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['==', ['get', 'class'], 'school'], paint: { 'fill-color': c.school } },
      { id: 'hospital', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['==', ['get', 'class'], 'hospital'], paint: { 'fill-color': c.hospital } },
      { id: 'grass', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'farmland'], true, false], paint: { 'fill-color': c.grass, 'fill-opacity': 0.6 } },
      { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': c.wood, 'fill-opacity': 0.75 } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': c.park, 'fill-opacity': 0.85 } },
      { id: 'park-outline', type: 'line', source: 'omt', 'source-layer': 'park', minzoom: 12, paint: { 'line-color': '#6fb85a', 'line-width': 1.5, 'line-dasharray': [3, 2] } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': c.waterLine, 'line-width': z(10, 1, 16, 5) } },
      { id: 'water-shore', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': c.waterLine, 'line-width': z(8, 1, 16, 4) } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': c.water } },
      {
        id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14,
        paint: { 'fill-color': c.building, 'fill-outline-color': c.buildingLine, 'fill-opacity': z(14, 0, 15, 0.9) },
      },
      {
        id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 14,
        filter: ['match', ['get', 'class'], ['path', 'track'], true, false],
        layout: { visibility: vis }, paint: { 'line-color': c.path, 'line-width': 2, 'line-dasharray': [2, 1.5] },
      },
      ...road('road-minor', ['minor', 'service'], c.minor, [[12, 0.5], [14, 2.5], [18, 16]], 2, 12, c.softCasing),
      ...road('road-mid', ['secondary', 'tertiary'], c.primary, [[9, 0.6], [13, 2.5], [18, 22]], 2.5, 10, c.softCasing),
      ...road('road-primary', ['primary', 'trunk'], c.primary, [[7, 1], [12, 3.5], [18, 26]], 3, 7),
      ...road('road-motorway', ['motorway'], c.motorway, [[5, 1], [10, 3], [18, 30]], 3.5, 5),
      {
        id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
        filter: ['==', ['get', 'class'], 'rail'],
        layout: { visibility: vis }, paint: { 'line-color': c.rail, 'line-width': z(11, 1, 16, 3), 'line-dasharray': [3, 2] },
      },
      {
        id: 'water-label', type: 'symbol', source: 'omt', 'source-layer': 'waterway', minzoom: 11,
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_REG, 'symbol-placement': 'line', 'text-size': 13, 'text-letter-spacing': 0.1 },
        paint: { 'text-color': c.waterLabel, 'text-halo-color': c.halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13,
        filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false],
        layout: { visibility: vis, 'text-field': ['get', 'name'], 'text-font': FONT_REG, 'symbol-placement': 'line', 'text-size': z(13, 10, 17, 14) },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 2 },
      },
      {
        id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11,
        filter: ['match', ['get', 'class'], ['neighbourhood', 'suburb', 'quarter'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_BOLD, 'text-size': z(11, 11, 15, 15), 'text-transform': 'uppercase', 'text-letter-spacing': 0.12, 'text-max-width': 8 },
        paint: { 'text-color': c.label, 'text-opacity': 0.7, 'text-halo-color': c.halo, 'text-halo-width': 2 },
      },
      {
        id: 'place-town', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: ['match', ['get', 'class'], ['city', 'town', 'village'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': FONT_BOLD, 'text-size': ['match', ['get', 'class'], 'city', 20, 15] },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 2.5 },
      },
    ],
  };
}
