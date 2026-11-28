import { useEffect, useRef, useState } from 'react';
import { shrinkPhoto } from '../lib/util.js';
import { KINDS } from '../lib/kinds.js';

// "I found it!" — photograph a mystery treasure and pin it where you're standing
export default function ChartModal({ item, me, locating, onLocate, onChart, onClose }) {
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!me) onLocate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  function chart() {
    const err = onChart(item, { photo, at: me });
    if (err) setError(err);
  }

  return (
    <div className="welcome chart" onClick={onClose}>
      <div className="welcome__card chart__card" onClick={(e) => e.stopPropagation()}>
        <button className="card__close" onClick={onClose} aria-label="Close">✕</button>
        <p className="welcome__kicker">❓ Mystery {KINDS[item.kind]?.one || 'treasure'} ❓</p>
        <h2>{item.name}</h2>
        <p>
          Nobody has put this one on the map yet. Find it, stand right next to it, and snap a photo. We'll drop the
          pin where you're standing.
        </p>

        <button className={`chart__shot ${photo ? 'chart__shot--done' : ''}`} onClick={() => fileRef.current.click()}>
          {photo ? (
            <img src={photo} alt={`Your photo of ${item.name}`} />
          ) : (
            <span>
              <b>📸</b>
              {busy ? 'Developing…' : 'Snap a photo'}
            </span>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
        {photo && (
          <button className="linklike" onClick={() => fileRef.current.click()}>
            Retake photo
          </button>
        )}

        <div className={`chart__where ${me ? 'chart__where--ok' : ''}`}>
          {me ? (
            <>📍 Got your position{me.acc ? ` (within ${Math.round(me.acc * 3.281)} ft)` : ''}</>
          ) : locating ? (
            <>🧭 Finding where you're standing…</>
          ) : (
            <>
              🤠 We need your location to place the pin.{' '}
              <button className="linklike" onClick={onLocate}>Try again</button>
            </>
          )}
        </div>

        {error && <div className="toast toast--info">{error}</div>}

        <button className="btn btn--primary btn--big" disabled={!photo || !me} onClick={chart}>
          📌 Put it on the map
        </button>
        <p className="chart__fine">
          Your pin and photo are saved on this device for now. Sharing them with other explorers (and voting on the
          best photo) comes when accounts arrive.
        </p>
      </div>
    </div>
  );
}
