// Friendly colors for each part of town (borders come later)
export const AREAS = {
  'Country Club Plaza': { color: '#c0573a', emoji: '🌹' },
  'Loose Park & Ward Parkway': { color: '#6b8e3d', emoji: '🌳' },
  'Brookside & South': { color: '#c99a2e', emoji: '🏡' },
  'Swope Park': { color: '#3f7a55', emoji: '🦒' },
  'Union Station & Crown Center': { color: '#a8476b', emoji: '🚂' },
  Downtown: { color: '#5b5b9a', emoji: '🏙️' },
  'Midtown & Westport': { color: '#d07a2d', emoji: '🎸' },
  Northeast: { color: '#2f7f8a', emoji: '🏰' },
  Northland: { color: '#3c6aa3', emoji: '🧭' },
  'East Side': { color: '#7b5aa6', emoji: '⚾' },
  'Kansas Side': { color: '#9c3b3b', emoji: '🌻' },
  Independence: { color: '#8a5a2b', emoji: '🎩' },
};

export const areaColor = (area) => AREAS[area]?.color ?? '#2bb3c0';

// Distance in meters between two lat/lng points
export function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function prettyDistance(m) {
  const miles = m / 1609.34;
  if (miles < 0.1) return `${Math.round(m * 3.281)} ft`;
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
}

export const directionsUrl = (f) =>
  `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`;

// How close you need to be to check in (approximate spots get more slack)
export const checkInRadius = (f) => f.radius ?? (f.approx ? 300 : 150);

const KEY = 'fountainhop.visits.v1';
export const loadVisits = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
export const saveVisits = (v) => localStorage.setItem(KEY, JSON.stringify(v));

// Generic localStorage helpers. save returns false when storage is full.
export const loadJSON = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
export const saveJSON = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

// Which part of town a point is in (same rules as scripts/build-landmarks.cjs)
export function nearestArea(p, known) {
  if (p.lat > 39.122) return 'Northland';
  if (p.lng < -94.6075) return 'Kansas Side';
  if (p.lng > -94.46) return 'Independence';
  if (p.lng > -94.5) return 'East Side';
  let best = 'Downtown';
  let bd = Infinity;
  for (const f of known) {
    const d = (f.lat - p.lat) ** 2 + ((f.lng - p.lng) * 0.78) ** 2;
    if (d < bd) {
      bd = d;
      best = f.area;
    }
  }
  return best;
}

// Shrink a camera photo to a small JPEG data URL so it fits in browser storage
export function shrinkPhoto(file, max = 560, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file does not look like a photo.'));
    };
    img.src = url;
  });
}
