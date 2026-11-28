import { useState } from 'react';
import { AREAS, areaColor, checkInRadius, directionsUrl, distanceMeters, prettyDistance } from '../lib/util.js';
import { KINDS } from '../lib/kinds.js';

export default function FountainCard({ fountain: f, visit, me, onClose, onCheckIn, onLocate, onUnchart }) {
  const [status, setStatus] = useState(null);
  const [imgOk, setImgOk] = useState(true);
  const dist = me ? distanceMeters(me, f) : null;

  function tryCheckIn() {
    if (!me) {
      setStatus({ kind: 'info', text: 'Getting your bearings… allow location and tap again.' });
      onLocate();
      return;
    }
    if (dist <= checkInRadius(f)) {
      onCheckIn(f, true);
      setStatus({ kind: 'yay', text: 'Claim staked! Yeehaw! 🤠⭐' });
    } else {
      setStatus({ kind: 'info', text: `You're ${prettyDistance(dist)} off, partner. Saddle up! 🐎` });
    }
  }

  return (
    <div className="card" role="dialog" aria-label={f.name}>
      <button className="card__close" onClick={onClose} aria-label="Close">✕</button>

      <div className="card__photo" style={{ '--pin': areaColor(f.area) }}>
        {f.photo && imgOk ? (
          <>
            <img src={f.photo.src} alt={f.name} loading="lazy" onError={() => setImgOk(false)} />
            {f.mine ? (
              <span className="card__credit">📷 Your photo · charted {new Date(f.chartedAt).toLocaleDateString()}</span>
            ) : (
              <a className="card__credit" href={f.photo.page} target="_blank" rel="noreferrer">
                📷 {f.photo.credit || 'Wikimedia Commons'} · {f.photo.license}
              </a>
            )}
          </>
        ) : (
          <div className="card__nophoto">
            <span className="card__nophoto-icon">📸</span>
            <strong>No likeness on record</strong>
            <span>Be the first to capture this one.</span>
          </div>
        )}
      </div>

      <div className="card__body">
        <div className="card__tags">
          <span className="chip" style={{ '--chip': areaColor(f.area) }}>
            {AREAS[f.area]?.emoji} {f.area}
          </span>
          {dist != null && <span className="chip chip--plain">📍 {prettyDistance(dist)}</span>}
          {visit && <span className="chip chip--gold">★ {visit.verified ? 'Claimed' : 'Been here'}</span>}
        </div>

        <p className="card__kicker">
          {f.mine
            ? '❓ Mystery solved by you ❓'
            : visit
              ? '★ Found ★'
              : (KINDS[f.kind] || KINDS.fountain).uncharted}
        </p>
        <h2 className="card__title">{f.name}</h2>
        {f.riddle && <p className="card__approx">🧩 Answer to the riddle "{f.riddle}"</p>}
        <p className="card__blurb">{f.blurb}</p>
        {f.approx && (
          <p className="card__approx">
            📌 {f.kind === 'sign' ? 'This mark is close by. Look up at the walls around you!' : 'This mark is a rough guess. Help us pin it down!'}
          </p>
        )}

        {status && <div className={`toast toast--${status.kind}`}>{status.text}</div>}

        <div className="card__actions">
          {!visit?.verified && (
            <button className="btn btn--primary" onClick={tryCheckIn}>⭐ I'm here! Stake my claim</button>
          )}
          <a className="btn" href={directionsUrl(f)} target="_blank" rel="noreferrer">🧭 Show me the way</a>
          {!f.mine && (
            <button className="btn btn--ghost" disabled title="Photo uploads are coming soon">📷 Add photo (soon)</button>
          )}
        </div>
        {f.mine && (
          <button className="linklike" onClick={() => onUnchart(f)}>
            Wrong spot? Take my pin back off the map
          </button>
        )}
        {!visit && (
          <button className="linklike" onClick={() => onCheckIn(f, false)}>
            I've been here before (no star, just a checkmark)
          </button>
        )}
      </div>
    </div>
  );
}
