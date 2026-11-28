import { areaColor } from './util.js';

// A little cartoon fountain drawn in SVG (white on the pin)
const FOUNTAIN_SVG = `
<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
  <path d="M16 4c-2 3-3 5-3 7 0 1.7 1.3 3 3 3s3-1.3 3-3c0-2-1-4-3-7z" fill="#fff"/>
  <path d="M9 10c-2 1.5-3 3-3 4.5M23 10c2 1.5 3 3 3 4.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
  <rect x="14.6" y="13" width="2.8" height="7" rx="1.2" fill="#fff"/>
  <path d="M5 19h22c0 3.3-2.7 6-6 6h-10c-3.3 0-6-2.7-6-6z" fill="#fff"/>
  <rect x="9" y="25" width="14" height="3" rx="1.5" fill="#fff"/>
</svg>`;

// Hand-inked "X marks the spot"
const X_SVG = `
<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
  <g stroke-linecap="round" fill="none">
    <path d="M9 8 C15 15, 23 24, 31 32" stroke="#3f2614" stroke-width="9"/>
    <path d="M31 7 C25 15, 17 23, 8 31" stroke="#3f2614" stroke-width="9"/>
    <path d="M9 8 C15 15, 23 24, 31 32" stroke="#b3311d" stroke-width="5.5"/>
    <path d="M31 7 C25 15, 17 23, 8 31" stroke="#b3311d" stroke-width="5.5"/>
    <path d="M11 10 C15 14, 19 19, 22 22" stroke="#e0644a" stroke-width="1.6" opacity=".8"/>
  </g>
</svg>`;

// Gold coin with a fountain stamped on it (found!)
const COIN_SVG = `
<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
  <circle cx="20" cy="21" r="16" fill="#3f2614"/>
  <circle cx="20" cy="19" r="16" fill="#e8b33a" stroke="#3f2614" stroke-width="2.5"/>
  <circle cx="20" cy="19" r="11.5" fill="none" stroke="#a87414" stroke-width="1.5" stroke-dasharray="2 2"/>
  <path d="M20 10.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#fff4cf" stroke="#a87414" stroke-width="1"/>
  <path d="M11 12 a12 12 0 0 1 8 -4.5" stroke="#fff6d8" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>
</svg>`;

// Old-map landmark symbol: an inked obelisk on a little mound
const MONUMENT_SVG = `
<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
  <ellipse cx="20" cy="35" rx="13" ry="3.5" fill="#3f2614" opacity=".25"/>
  <path d="M17 9 L20 3 L23 9 L24.5 31 L15.5 31 Z" fill="#6b4a2b" stroke="#3f2614" stroke-width="2" stroke-linejoin="round"/>
  <path d="M19 10 L20 6 L20.6 10 L21 29 L19.4 29 Z" fill="#a8835a"/>
  <rect x="11" y="30" width="18" height="5" rx="1.5" fill="#8a6238" stroke="#3f2614" stroke-width="2"/>
</svg>`;

// Storybook pin icon for landmarks: a little statue on a plinth
const STATUE_SVG = `
<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
  <circle cx="16" cy="7" r="3.6" fill="#fff"/>
  <path d="M11 21 L12.5 12.5 Q16 10.5 19.5 12.5 L21 21 Z" fill="#fff"/>
  <rect x="9" y="22" width="14" height="3" rx="1" fill="#fff"/>
  <rect x="7" y="25.5" width="18" height="3" rx="1" fill="#fff"/>
</svg>`;

// Historical marker: a dark plaque on a post
const PLAQUE_SVG = `
<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
  <rect x="18" y="22" width="4" height="14" fill="#6b4a2b" stroke="#3f2614" stroke-width="1.5"/>
  <path d="M6 6 h28 a2 2 0 0 1 2 2 v13 a2 2 0 0 1 -2 2 h-28 a2 2 0 0 1 -2 -2 v-13 a2 2 0 0 1 2 -2z" fill="#3d5a3a" stroke="#3f2614" stroke-width="2"/>
  <path d="M9 10 h22 M9 14 h22 M9 18 h15" stroke="#e8d9a8" stroke-width="1.6" stroke-linecap="round"/>
  <ellipse cx="20" cy="37" rx="8" ry="2" fill="#3f2614" opacity=".25"/>
</svg>`;

// Ghost sign: a friendly little ghost
const GHOST_SVG = `
<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
  <path d="M8 34 V17 a12 12 0 0 1 24 0 V34 l-4 -3 -4 3 -4 -3 -4 3 -4 -3z" fill="#fbf3dc" stroke="#3f2614" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="15.5" cy="17" rx="2" ry="2.8" fill="#3f2614"/>
  <ellipse cx="24.5" cy="17" rx="2" ry="2.8" fill="#3f2614"/>
  <path d="M17 23 q3 3 6 0" stroke="#3f2614" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <circle cx="12.5" cy="21.5" r="1.6" fill="#e9a08a" opacity=".7"/><circle cx="27.5" cy="21.5" r="1.6" fill="#e9a08a" opacity=".7"/>
</svg>`;

// Lookout: a brass spyglass
const SPYGLASS_SVG = `
<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
  <g transform="rotate(-35 20 20)" stroke="#3f2614" stroke-width="2" stroke-linejoin="round">
    <rect x="3" y="15" width="10" height="10" rx="1.5" fill="#8a6238"/>
    <rect x="12" y="13.5" width="12" height="13" rx="1.5" fill="#c9962f"/>
    <rect x="23" y="12" width="13" height="16" rx="2" fill="#e8b33a"/>
    <path d="M26 15 v10" stroke="#fff4cf" stroke-width="1.6" opacity=".8"/>
  </g>
</svg>`;

// Little Free Library: a tiny house on a post with books inside
const LIBRARY_SVG = `
<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
  <rect x="18" y="26" width="4" height="11" fill="#6b4a2b" stroke="#3f2614" stroke-width="1.5"/>
  <path d="M6 15 L20 4 L34 15 Z" fill="#b3311d" stroke="#3f2614" stroke-width="2" stroke-linejoin="round"/>
  <rect x="9" y="14" width="22" height="13" fill="#e8d3a0" stroke="#3f2614" stroke-width="2"/>
  <rect x="12" y="17" width="3" height="8" fill="#3c6aa3"/><rect x="15.5" y="18" width="3" height="7" fill="#6b8e3d"/>
  <rect x="19" y="17" width="3" height="8" fill="#e0a63a"/><rect x="22.5" y="19" width="5" height="6" fill="#a8476b" transform="rotate(-12 25 22)"/>
</svg>`;

// Riddle answer: a red wax seal
const SEAL_SVG = `
<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
  <path d="M20 3 l4 3 5-1 2 4.5 4.5 2-1 5 3 4-3 4 1 5-4.5 2-2 4.5-5-1-4 3-4-3-5 1-2-4.5-4.5-2 1-5-3-4 3-4-1-5 4.5-2 2-4.5 5 1z" fill="#a8261a" stroke="#3f2614" stroke-width="1.8" stroke-linejoin="round"/>
  <circle cx="20" cy="20" r="9" fill="none" stroke="#e0644a" stroke-width="1.5"/>
  <text x="20" y="25" text-anchor="middle" font-family="Rye, serif" font-size="14" fill="#fbe3c8">?</text>
</svg>`;

const KIND_ICONS = { marker: PLAQUE_SVG, sign: GHOST_SVG, lookout: SPYGLASS_SVG, library: LIBRARY_SVG, riddle: SEAL_SVG };
const KIND_EMOJI = { marker: '📜', sign: '👻', lookout: '🔭', library: '📚', riddle: '🧩' };

const esc = (s) => s.replace(/</g, '&lt;');

export function pinHtml(f, { visited, selected, theme }) {
  const isLandmark = f.kind === 'landmark';
  if (f.mine) {
    // A player-charted mystery: their own photo, tacked to the map
    return `
      <div class="mark mark--mine ${selected ? 'mark--selected' : ''}">
        ${selected ? '<div class="mark__ring"></div>' : ''}
        <div class="snap"><img src="${f.photo.src}" alt=""><i></i></div>
        <div class="pin__tip">📸 ${esc(f.name)}</div>
      </div>`;
  }
  if (theme === 'frontier') {
    const icon = visited ? COIN_SVG : KIND_ICONS[f.kind] || (isLandmark ? MONUMENT_SVG : X_SVG);
    return `
      <div class="mark mark--${f.kind} ${isLandmark || KIND_ICONS[f.kind] ? 'mark--landmark' : ''} ${visited ? 'mark--found' : ''} ${selected ? 'mark--selected' : ''} ${f.approx ? 'mark--approx' : ''}" style="--pin:${areaColor(f.area)}">
        ${selected ? '<div class="mark__ring"></div>' : ''}
        <div class="mark__icon">${icon}</div>
        <div class="pin__tip">${visited ? '' : '?'} ${esc(f.name)}</div>
      </div>`;
  }
  const color = visited ? '#ffc93c' : areaColor(f.area);
  return `
    <div class="pin ${isLandmark ? 'pin--landmark' : ''} ${selected ? 'pin--selected' : ''} ${f.approx ? 'pin--approx' : ''}" style="--pin:${color}">
      <div class="pin__bubble">${KIND_EMOJI[f.kind] ? `<span class="pin__emoji">${KIND_EMOJI[f.kind]}</span>` : isLandmark ? STATUE_SVG : FOUNTAIN_SVG}</div>
      ${visited ? '<div class="pin__badge">★</div>' : ''}
      ${selected ? '<div class="pin__ripple"></div><div class="pin__ripple pin__ripple--2"></div>' : ''}
      <div class="pin__tip">${esc(f.name)}</div>
    </div>`;
}

export const meHtml = '<div class="me"><div class="me__dot">🤠</div><div class="me__pulse"></div></div>';

// Decorative compass rose for the corner of the map
export const COMPASS_SVG = `
<svg viewBox="0 -14 120 134" width="100%" height="100%" aria-hidden="true" style="overflow:visible">
  <g fill="none" stroke="#4e2f16">
    <circle cx="60" cy="60" r="50" stroke-width="1.5"/>
    <circle cx="60" cy="60" r="44" stroke-width="0.8" stroke-dasharray="2 3"/>
  </g>
  <g stroke="#4e2f16" stroke-width="1.2" stroke-linejoin="round">
    <path d="M60 8 L68 60 L60 52 L52 60 Z" fill="#b3311d"/>
    <path d="M60 112 L52 60 L60 68 L68 60 Z" fill="#f1e2b8"/>
    <path d="M8 60 L60 52 L52 60 L60 68 Z" fill="#f1e2b8"/>
    <path d="M112 60 L60 68 L68 60 L60 52 Z" fill="#f1e2b8"/>
    <path d="M60 60 L84 36 L64 56 Z M60 60 L36 84 L56 64 Z M60 60 L36 36 L56 56 Z M60 60 L84 84 L64 64 Z" fill="#c9a76a"/>
  </g>
  <circle cx="60" cy="60" r="4" fill="#4e2f16"/>
  <text x="60" y="2" text-anchor="middle" font-family="Rye, serif" font-size="15" fill="#4e2f16">N</text>
</svg>`;
