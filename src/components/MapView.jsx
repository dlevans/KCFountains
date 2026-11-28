import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { buildStyle } from '../lib/mapStyle.js';
import { makeHatch } from '../lib/frontierStyle.js';
import { meHtml, pinHtml } from '../lib/icons.js';
import { Fog } from '../lib/fog.js';

const KC_CENTER = [-94.578, 39.065];
const KC_BOUNDS = [
  [-95.1, 38.65],
  [-94.1, 39.5],
];

export default function MapView({ fountains, visits, selectedId, me, flyTarget, theme, roads, show, fog, fogPoints, onPick }) {
  const box = useRef(null);
  const map = useRef(null);
  const fogLayer = useRef(null);
  const markers = useRef(new Map());
  const meMarker = useRef(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  // Create the map once
  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current,
      style: buildStyle(theme, { roads }),
      center: KC_CENTER,
      zoom: 11.3,
      minZoom: 9,
      maxZoom: 18,
      maxBounds: KC_BOUNDS,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true },
    });
    m.touchZoomRotate.disableRotation();
    m.on('styleimagemissing', (e) => {
      if (e.id === 'hatch' && !m.hasImage('hatch')) m.addImage('hatch', makeHatch());
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.current = m;
    fogLayer.current = new Fog(m);
    return () => {
      fogLayer.current.remove();
      m.remove();
      markers.current.clear();
      meMarker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep one marker per treasure (players can add their own, so this list grows)
  useEffect(() => {
    const m = map.current;
    const ids = new Set(fountains.map((f) => f.id));
    for (const [id, { mk }] of markers.current) {
      if (!ids.has(id)) {
        mk.remove();
        markers.current.delete(id);
      }
    }
    for (const f of fountains) {
      if (markers.current.has(f.id)) continue;
      const el = document.createElement('button');
      el.className = 'pin-wrap';
      el.setAttribute('aria-label', f.name);
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onPickRef.current(f);
      });
      const mk = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([f.lng, f.lat]).addTo(m);
      markers.current.set(f.id, { mk, el });
    }
  }, [fountains]);

  // Swap the paint job without rebuilding the map
  const firstTheme = useRef(true);
  useEffect(() => {
    if (firstTheme.current) {
      firstTheme.current = false;
      return;
    }
    map.current?.setStyle(buildStyle(theme, { roads }));
  }, [theme, roads]);

  // Repaint pins when visits / selection change
  useEffect(() => {
    for (const f of fountains) {
      const entry = markers.current.get(f.id);
      if (!entry) continue;
      const selected = f.id === selectedId;
      entry.el.innerHTML = pinHtml(f, { visited: !!visits[f.id], selected, theme });
      entry.el.style.zIndex = selected ? 10 : '';
      entry.el.style.display = selected || show === 'all' || show === f.kind ? '' : 'none';
    }
  }, [fountains, visits, selectedId, theme, show]);

  useEffect(() => {
    fogLayer.current?.update({ points: fogPoints, enabled: fog, theme });
  }, [fogPoints, fog, theme]);

  useEffect(() => {
    if (!flyTarget || !map.current) return;
    const m = map.current;
    m.flyTo({ center: [flyTarget.lng, flyTarget.lat], zoom: Math.max(m.getZoom(), 15), speed: 1.4, essential: true });
  }, [flyTarget]);

  useEffect(() => {
    if (!me || !map.current) return;
    if (!meMarker.current) {
      const el = document.createElement('div');
      el.className = 'me-wrap';
      el.innerHTML = meHtml;
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(map.current);
    } else {
      meMarker.current.setLngLat([me.lng, me.lat]);
    }
  }, [me]);

  return <div ref={box} className="map" />;
}
