// Fog of war: a canvas laid over the map (under the markers) that starts
// covered and gets wiped clear around every place the explorer has been.

const LOOKS = {
  frontier: { fill: 'rgba(214, 186, 132, 0.88)', speck: 'rgba(110, 70, 30, 0.10)', edge: 'rgba(120, 78, 36, 0.35)' },
  storybook: { fill: 'rgba(250, 247, 255, 0.82)', speck: 'rgba(160, 150, 200, 0.10)', edge: 'rgba(150, 140, 190, 0.3)' },
  sunny: { fill: 'rgba(255, 255, 255, 0.80)', speck: 'rgba(120, 180, 220, 0.10)', edge: 'rgba(120, 170, 210, 0.3)' },
};

function makeTexture(speck) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = speck;
  // deterministic speckle so it doesn't shimmer between redraws
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const r = rnd() * 1.6 + 0.3;
    g.beginPath();
    g.arc(rnd() * 160, rnd() * 160, r, 0, Math.PI * 2);
    g.fill();
  }
  // a few faint cloud swirls
  g.strokeStyle = speck;
  g.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(rnd() * 160, rnd() * 160, 10 + rnd() * 20, rnd() * 3, rnd() * 3 + 2);
    g.stroke();
  }
  return c;
}

export class Fog {
  constructor(map) {
    this.map = map;
    this.points = [];
    this.enabled = true;
    this.setTheme('frontier');
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fog';
    map.getCanvas().after(this.canvas);
    this.draw = this.draw.bind(this);
    this.frame = 0;
    this.schedule = () => {
      if (!this.frame) this.frame = requestAnimationFrame(() => ((this.frame = 0), this.draw()));
    };
    map.on('move', this.schedule);
    map.on('resize', this.schedule);
    this.schedule();
  }

  setTheme(theme) {
    const look = LOOKS[theme] || LOOKS.frontier;
    if (look === this.look) return;
    this.look = look;
    this.texture = makeTexture(look.speck);
    this.pattern = null;
    this.schedule?.();
  }

  update({ points, enabled, theme }) {
    this.points = points;
    this.enabled = enabled;
    this.setTheme(theme);
    this.schedule();
  }

  draw() {
    const { canvas, map } = this;
    const host = map.getContainer();
    const w = host.clientWidth;
    const h = host.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    canvas.style.display = this.enabled ? '' : 'none';
    if (!this.enabled) return;

    g.fillStyle = this.look.fill;
    g.fillRect(0, 0, w, h);
    if (!this.pattern) this.pattern = g.createPattern(this.texture, 'repeat');
    g.fillStyle = this.pattern;
    g.fillRect(0, 0, w, h);

    // Wipe the fog away around each explored point (soft, cloudy edges)
    const holes = [];
    for (const p of this.points) {
      const c = map.project([p.lng, p.lat]);
      const n = map.project([p.lng, p.lat + p.r / 111320]);
      const r = Math.abs(c.y - n.y);
      if (c.x < -r * 1.6 || c.y < -r * 1.6 || c.x > w + r * 1.6 || c.y > h + r * 1.6) continue;
      holes.push({ x: c.x, y: c.y, r, seed: Math.abs(Math.sin(p.lat * 9301 + p.lng * 49297)) });
    }
    g.globalCompositeOperation = 'destination-out';
    const puff = (x, y, r, inner) => {
      const grad = g.createRadialGradient(x, y, r * inner, x, y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    for (const o of holes) {
      puff(o.x, o.y, o.r, 0.45);
      // ring of smaller puffs so the edge looks like torn cloud, not a circle
      for (let i = 0; i < 7; i++) {
        const a = o.seed * 6.283 + (i * 6.283) / 7;
        const d = o.r * (0.55 + 0.2 * Math.sin(o.seed * 50 + i * 2.1));
        puff(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, o.r * (0.45 + 0.15 * Math.cos(o.seed * 31 + i)), 0.2);
      }
    }
  }

  remove() {
    cancelAnimationFrame(this.frame);
    this.map.off('move', this.schedule);
    this.map.off('resize', this.schedule);
    this.canvas.remove();
  }
}
