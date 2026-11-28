import { useMemo, useState } from 'react';
import { AREAS, areaColor, distanceMeters, prettyDistance } from '../lib/util.js';
import { KINDS } from '../lib/kinds.js';

function RiddleCard({ r, state = {}, pin, onHint, onReveal, onCheck, onPick }) {
  const [msg, setMsg] = useState(null);
  const solved = !!state.solved;
  return (
    <li className={`riddle ${solved ? 'riddle--solved' : ''}`}>
      <h3>
        {solved ? '★' : '🧩'} {r.title}
      </h3>
      <p className="riddle__lines">
        {r.lines.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </p>
      {state.hint && !solved && <p className="riddle__hint">💡 {r.hint}</p>}
      {(solved || state.revealed) && (
        <p className="riddle__answer">
          {solved ? '★ Solved: ' : '🤫 The answer: '}
          <b>{r.answer}</b>
          {!solved && ' Go there and tap "Is it here?" to earn the star.'}
        </p>
      )}
      {msg && <div className={`toast toast--${msg.kind}`}>{msg.text}</div>}
      <div className="riddle__actions">
        {!solved && (
          <button className="btn btn--primary" onClick={() => setMsg(onCheck(r))}>
            📍 Is it here?
          </button>
        )}
        {!solved && !state.hint && (
          <button className="btn" onClick={() => onHint(r)}>
            💡 Hint
          </button>
        )}
        {pin && (
          <button className="btn" onClick={() => onPick(pin)}>
            🗺️ Show on map
          </button>
        )}
      </div>
      {!solved && state.hint && !state.revealed && (
        <button className="linklike" onClick={() => onReveal(r)}>
          Totally stuck? Show me the answer
        </button>
      )}
    </li>
  );
}

export default function ListPanel({
  fountains, unmapped, riddles, riddleState, riddlePins, visits, me, initialTab = 'map',
  onPick, onFound, onRiddleHint, onRiddleReveal, onRiddleCheck, onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  const [q, setQ] = useState('');
  const [area, setArea] = useState(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = fountains.filter(
      (f) => (!area || f.area === area) && (!needle || f.name.toLowerCase().includes(needle))
    );
    if (me) list = [...list].sort((a, b) => distanceMeters(me, a) - distanceMeters(me, b));
    else list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [fountains, q, area, me]);

  const hunting = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return unmapped.filter((n) => !needle || n.name.toLowerCase().includes(needle));
  }, [unmapped, q]);

  const countKind = (k) => hunting.filter((n) => n.kind === k).length;
  const huntSummary = Object.keys(KINDS)
    .filter((k) => countKind(k))
    .map((k) => `${countKind(k)} mystery ${KINDS[k].plural}`);

  return (
    <aside className="panel">
      <div className="panel__head">
        <div className="tabs">
          <button className={tab === 'map' ? 'on' : ''} onClick={() => setTab('map')}>
            🗺️ Charted <b>{fountains.length}</b>
          </button>
          <button className={tab === 'hunt' ? 'on' : ''} onClick={() => setTab('hunt')}>
            ❓ Mysteries <b>{unmapped.length}</b>
          </button>
          <button className={tab === 'riddles' ? 'on' : ''} onClick={() => setTab('riddles')}>
            🧩 Riddles
          </button>
        </div>
        <button className="panel__close" onClick={onClose} aria-label="Close list">✕</button>
      </div>

      {tab !== 'riddles' && (
        <input
          className="search"
          placeholder={tab === 'map' ? 'Search the map…' : 'Search the mysteries…'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}

      {tab === 'map' && (
        <>
          <div className="chips">
            <button className={`chip ${!area ? 'chip--on' : ''}`} onClick={() => setArea(null)}>All</button>
            {Object.entries(AREAS).map(([name, a]) => (
              <button
                key={name}
                className={`chip ${area === name ? 'chip--on' : ''}`}
                style={{ '--chip': a.color }}
                onClick={() => setArea(area === name ? null : name)}
              >
                {a.emoji} {name}
              </button>
            ))}
          </div>
          <ul className="list">
            {rows.map((f) => {
              const v = visits[f.id];
              return (
                <li key={f.id}>
                  <button onClick={() => onPick(f)}>
                    <span className="dot" style={{ background: v ? '#ffc93c' : areaColor(f.area) }}>
                      {v ? '★' : KINDS[f.kind]?.mark}
                    </span>
                    <span className="list__name">
                      {f.name}
                      <small>
                        {KINDS[f.kind]?.one} · {f.area}
                      </small>
                    </span>
                    {me && <span className="list__dist">{prettyDistance(distanceMeters(me, f))}</span>}
                  </button>
                </li>
              );
            })}
            {!rows.length && <li className="empty">Nothing matches. Try another search!</li>}
          </ul>
        </>
      )}

      {tab === 'hunt' && (
        <>
          <p className="hunt-intro">
            Rumor has it these exist, but nobody has put them on the map yet: <b>{huntSummary.join(', ')}</b>. Some hide
            inside hotels, offices or quiet neighborhoods. Track one down, photograph it, and it goes on the map with
            your name on it.
          </p>
          <ul className="list list--hunt">
            {hunting.map((n) => (
              <li key={n.kind + n.name}>
                <span className="dot dot--hunt" title={KINDS[n.kind].one}>
                  {n.kind === 'fountain' ? '?' : KINDS[n.kind].mark}
                </span>
                <span className="list__name">{n.name}</span>
                <button className="found-btn" onClick={() => onFound(n)} title="I found this one!">
                  📸 Found it!
                </button>
              </li>
            ))}
            {!hunting.length && <li className="empty">No mysteries match. Try another search!</li>}
          </ul>
        </>
      )}

      {tab === 'riddles' && (
        <>
          <p className="hunt-intro">
            Each riddle leads to a secret spot that isn't on the map. Figure it out, go there, and tap{' '}
            <b>Is it here?</b> We'll tell you if you're hot or cold!
          </p>
          <ul className="riddles">
            {riddles.map((r) => (
              <RiddleCard
                key={r.id}
                r={r}
                state={riddleState[r.id]}
                pin={riddlePins.find((p) => p.id === r.id)}
                onHint={onRiddleHint}
                onReveal={onRiddleReveal}
                onCheck={onRiddleCheck}
                onPick={onPick}
              />
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
