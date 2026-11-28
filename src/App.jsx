import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import data from './data/fountains.json';
import MapView from './components/MapView.jsx';
import { distanceMeters, loadJSON, loadVisits, nearestArea, saveJSON, saveVisits } from './lib/util.js';
import { COMPASS_SVG } from './lib/icons.js';
import { FILTER_KINDS, KINDS, decodeSecret } from './lib/kinds.js';
import FountainCard from './components/FountainCard.jsx';
import ListPanel from './components/ListPanel.jsx';
import ChartModal from './components/ChartModal.jsx';
import AccountModal from './components/AccountModal.jsx';
import { cloudEnabled, deletePhoto, isAdult, loadSave, mergeSaves, signOut, supabase, writeSave } from './lib/cloud.js';

const MINE_KEY = 'fountainhop.mine.v1';
const TRAIL_KEY = 'fountainhop.trail.v1';
const RIDDLE_KEY = 'fountainhop.riddles.v1';
// How far the fog lifts (meters) around a found treasure and around places you've stood
const FOUND_CLEAR = 550;
const TRAIL_CLEAR = 380;

const STYLES = {
  frontier: { label: '🗺️ Old map' },
  storybook: { label: '📖 Storybook' },
  sunny: { label: '☀️ Sunny' },
};
const ORDER = Object.keys(STYLES);

// Riddles with their answers unwrapped (kept out of plain sight in the data file)
const RIDDLES = data.riddles.map((r) => ({ ...r, ...decodeSecret(r.secret) }));

const usePref = (key, initial) => {
  const [v, setV] = useState(() => loadJSON(key, initial));
  useEffect(() => void saveJSON(key, v), [key, v]);
  return [v, setV];
};

function Confetti() {
  const drops = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        dur: 1.2 + Math.random() * 0.8,
        emoji: ['⭐', '💰', '💧', '✨', '🤠'][i % 5],
      })),
    []
  );
  return (
    <div className="confetti" aria-hidden="true">
      {drops.map((d, i) => (
        <span key={i} style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }}>
          {d.emoji}
        </span>
      ))}
    </div>
  );
}

export default function App() {
  const [mine, setMine] = useState(() => loadJSON(MINE_KEY, []));
  const [trail, setTrail] = useState(() => loadJSON(TRAIL_KEY, []));
  const [riddleState, setRiddleState] = usePref(RIDDLE_KEY, {});

  // Riddle answers appear on the map once solved or revealed
  const riddlePins = useMemo(
    () =>
      RIDDLES.filter((r) => riddleState[r.id]?.solved || riddleState[r.id]?.revealed).map((r) => ({
        id: r.id,
        kind: 'riddle',
        name: r.answer,
        lat: r.lat,
        lng: r.lng,
        radius: r.radius,
        area: r.area,
        blurb: `${r.fact} 📍 ${r.where}`,
        riddle: r.title,
      })),
    [riddleState]
  );
  const fountains = useMemo(
    () => [...data.fountains, ...data.landmarks, ...data.extras, ...mine, ...riddlePins],
    [mine, riddlePins]
  );
  const unmapped = useMemo(() => {
    const solved = new Set(mine.map((m) => m.kind + m.name));
    return [
      ...data.unmapped.map((name) => ({ name, kind: 'fountain' })),
      ...data.unmappedLandmarks.map((name) => ({ name, kind: 'landmark' })),
      ...data.unmappedExtras,
    ].filter((n) => !solved.has(n.kind + n.name));
  }, [mine]);
  const [selected, setSelected] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [visits, setVisits] = useState(loadVisits);
  const [me, setMe] = useState(null);
  const [locating, setLocating] = useState(false);
  const [style, setStyle] = usePref('fountainhop.style', 'frontier');
  const [roads, setRoads] = usePref('fountainhop.roads', false);
  const [show, setShowRaw] = usePref('fountainhop.show', 'all');
  const [fog, setFog] = usePref('fountainhop.fog', true);
  const [showList, setShowList] = useState(false);
  const [listTab, setListTab] = useState('map');
  const [charting, setCharting] = useState(null);
  const [showWelcome, setShowWelcome] = useState(() => !localStorage.getItem('fountainhop.welcomed.v4'));
  const [party, setParty] = useState(0);
  const watchId = useRef(null);
  const setShow = (k) => setShowRaw(show === k && k !== 'all' ? 'all' : k);

  useEffect(() => saveVisits(visits), [visits]);

  // ---- Accounts (adults only) and cloud saves
  const [user, setUser] = useState(null);
  const [sync, setSync] = useState('off');
  const [showAccount, setShowAccount] = useState(false);
  const [accountNotice, setAccountNotice] = useState(null);
  const cloudReady = useRef(false);
  const latest = useRef();
  latest.current = { visits, riddles: riddleState, trail, pins: mine };

  useEffect(() => {
    if (!cloudEnabled) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const applySave = (s) => {
    setVisits(s.visits);
    setRiddleState(s.riddles);
    setTrail(s.trail);
    saveJSON(TRAIL_KEY, s.trail);
    setMine(s.pins);
    saveJSON(MINE_KEY, s.pins);
  };

  // On sign-in: combine this device's progress with the account's, then keep saving
  const userId = user?.id;
  useEffect(() => {
    cloudReady.current = false;
    if (!user) return setSync('off');
    if (!isAdult(user)) {
      signOut();
      setAccountNotice('Accounts are for adults 18 and older. Please confirm your age to sign in.');
      setShowAccount(true);
      return;
    }
    let live = true;
    setSync('loading');
    loadSave(user.id)
      .then((cloud) => {
        if (!live) return;
        applySave(mergeSaves(latest.current, cloud));
        cloudReady.current = true;
        setSync('saving');
      })
      .catch(() => live && setSync('error'));
    return () => void (live = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (!cloudReady.current || !userId) return;
    setSync('saving');
    const t = setTimeout(async () => {
      try {
        const pins = await writeSave(userId, latest.current);
        // Remember where newly uploaded photos live
        if (pins.some((p, i) => p.photo?.path !== mine[i]?.photo?.path)) {
          setMine(pins);
          saveJSON(MINE_KEY, pins);
        }
        setSync('saved');
      } catch {
        setSync('error');
      }
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, visits, riddleState, trail, mine]);
  useEffect(() => () => watchId.current != null && navigator.geolocation.clearWatch(watchId.current), []);

  // Remember everywhere you've stood, so the fog stays lifted there
  useEffect(() => {
    if (!me) return;
    setTrail((t) => {
      const last = t[t.length - 1];
      if (last && distanceMeters(me, { lat: last[0], lng: last[1] }) < 120) return t;
      const next = [...t, [+me.lat.toFixed(5), +me.lng.toFixed(5)]].slice(-3000);
      saveJSON(TRAIL_KEY, next);
      return next;
    });
  }, [me]);

  const fogPoints = useMemo(() => {
    const pts = fountains
      .filter((f) => visits[f.id])
      .map((f) => ({ lat: f.lat, lng: f.lng, r: f.kind === 'lookout' ? FOUND_CLEAR * 2.2 : FOUND_CLEAR }));
    for (const [lat, lng] of trail) pts.push({ lat, lng, r: TRAIL_CLEAR });
    if (me) pts.push({ lat: me.lat, lng: me.lng, r: TRAIL_CLEAR });
    return pts;
  }, [fountains, visits, trail, me]);

  const kind = KINDS[show] && show !== 'riddle' ? show : 'all';
  // Riddle answers are counted on their own, not in the treasure total
  const shown = fountains.filter((f) => f.kind !== 'riddle' && (kind === 'all' || f.kind === kind));
  const mysteries = unmapped.filter((n) => kind === 'all' || n.kind === kind);
  const visitedCount = shown.filter((f) => visits[f.id]).length;
  const starCount = shown.filter((f) => visits[f.id]?.verified).length;
  const pct = Math.round((visitedCount / Math.max(shown.length, 1)) * 100);
  const nounPlural = kind === 'all' ? 'treasures' : KINDS[kind].plural;
  const riddlesSolved = RIDDLES.filter((r) => riddleState[r.id]?.solved).length;
  const theme = STYLES[style] ? style : 'frontier';
  const nextStyle = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];

  const locate = useCallback((fly = true) => {
    if (!navigator.geolocation) return;
    setLocating(true);
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    let first = true;
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
        setMe(p);
        setLocating(false);
        if (first && fly) setFlyTarget({ ...p, t: Date.now() });
        first = false;
      },
      () => setLocating(false),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  }, []);

  const pick = useCallback((f) => {
    setSelected(f);
    setFlyTarget({ lat: f.lat, lng: f.lng, t: Date.now() });
    setShowList(false);
  }, []);

  const surprise = () => {
    const left = shown.filter((f) => !visits[f.id]);
    const pool = left.length ? left : shown;
    const choice = me
      ? [...pool].sort((a, b) => distanceMeters(me, a) - distanceMeters(me, b))[0]
      : pool[Math.floor(Math.random() * pool.length)];
    pick(choice);
  };

  const checkIn = (f, verified) => {
    setVisits((v) => ({ ...v, [f.id]: { at: new Date().toISOString(), verified } }));
    if (verified) setParty((n) => n + 1);
    if (verified && f.kind === 'riddle') setRiddleState((s) => ({ ...s, [f.id]: { ...s[f.id], solved: new Date().toISOString() } }));
  };

  const openList = (tab) => {
    setListTab(tab);
    setShowList((s) => !s || tab !== listTab);
  };

  // ---- Riddles
  const riddleHint = (r) => setRiddleState((s) => ({ ...s, [r.id]: { ...s[r.id], hint: true } }));
  const riddleReveal = (r) => setRiddleState((s) => ({ ...s, [r.id]: { ...s[r.id], hint: true, revealed: true } }));
  // "Is it here?" Returns a message for the riddle card (hot / warm / cold, or solved!)
  const riddleCheck = (r) => {
    if (!me) {
      locate(false);
      return { kind: 'info', text: '🧭 Getting your bearings… allow location, then tap again.' };
    }
    const d = distanceMeters(me, r);
    if (d <= r.radius) {
      setRiddleState((s) => ({ ...s, [r.id]: { ...s[r.id], solved: new Date().toISOString() } }));
      setVisits((v) => ({ ...v, [r.id]: { at: new Date().toISOString(), verified: true } }));
      setParty((n) => n + 1);
      return { kind: 'yay', text: `🎉 You solved it! It's ${r.answer}!` };
    }
    if (d < 800) return { kind: 'hot', text: "🔥 You're HOT! It's really close. Look around!" };
    if (d < 3000) return { kind: 'warm', text: "♨️ Warm… you're in the right part of town." };
    return { kind: 'cold', text: '🧊 Brrr, cold! Read the riddle again, partner.' };
  };

  // Put a mystery on the map at the explorer's position. Returns an error message on failure.
  const chartMystery = (item, { photo, at }) => {
    const entry = {
      id: 'my-' + Date.now().toString(36),
      name: item.name,
      kind: item.kind,
      lat: +at.lat.toFixed(6),
      lng: +at.lng.toFixed(6),
      area: nearestArea(at, data.fountains),
      blurb: 'You tracked this one down and put it on the map yourself. Nice work, explorer!',
      photo: { src: photo },
      mine: true,
      chartedAt: new Date().toISOString(),
    };
    const next = [...mine, entry];
    if (!saveJSON(MINE_KEY, next)) return "This device's storage is full, so the photo couldn't be saved.";
    setMine(next);
    setCharting(null);
    checkIn(entry, true);
    pick(entry);
    return null;
  };

  const unchart = (f) => {
    if (userId) deletePhoto(f.photo?.path);
    const next = mine.filter((m) => m.id !== f.id);
    saveJSON(MINE_KEY, next);
    setMine(next);
    setVisits(({ [f.id]: _gone, ...rest }) => rest);
    setSelected(null);
  };

  const closeWelcome = () => {
    localStorage.setItem('fountainhop.welcomed.v4', '1');
    setShowWelcome(false);
  };

  const countOf = (k) => fountains.filter((f) => f.kind === k).length;

  return (
    <div className={`app style-${theme}`}>
      <MapView
        fountains={fountains}
        visits={visits}
        selectedId={selected?.id}
        me={me}
        flyTarget={flyTarget}
        theme={theme}
        roads={roads}
        show={kind}
        fog={fog}
        fogPoints={fogPoints}
        onPick={pick}
      />
      {theme === 'frontier' && (
        <>
          <div className="vignette" aria-hidden="true" />
          <div className="compass" aria-hidden="true" dangerouslySetInnerHTML={{ __html: COMPASS_SVG }} />
        </>
      )}

      {/* Header */}
      <header className="hud">
        <div className="brand">
          <span className="brand__logo">⛲</span>
          <div>
            <h1>Fountain Hop <span>KC</span></h1>
            <p>There's treasure out there. Go find it.</p>
          </div>
        </div>
        <div className="progress" title={`${visitedCount} found, ${starCount} claimed on site`}>
          <div className="progress__label">
            <b>{visitedCount}</b> of {shown.length} {nounPlural} found · <span>★ {starCount} claimed</span>
          </div>
          <div className="progress__bar">
            <div className="progress__fill" style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
          <div className="progress__links">
            <button onClick={() => openList('hunt')} title="Places nobody has put on the map yet">
              ❓ {mysteries.length} mysteries
            </button>
            <button onClick={() => openList('riddles')} title="Solve riddles to find secret places">
              🧩 {riddlesSolved}/{RIDDLES.length} riddles
            </button>
          </div>
        </div>
      </header>

      {/* Side buttons */}
      <div className="tools">
        <button className="fab" onClick={() => openList('map')} title="Field guide (list)">📜</button>
        {cloudEnabled && (
          <button
            className={`fab fab--wide ${user ? 'fab--on' : ''}`}
            onClick={() => setShowAccount(true)}
            title={user ? `Signed in as ${user.email}` : 'Sign in to save your progress (18+)'}
          >
            {user ? (sync === 'error' ? '⚠️ Saved here' : sync === 'saved' ? '☁️ Saved' : '🔄 Saving') : '🔐 Sign in'}
          </button>
        )}
        <button className={`fab ${locating ? 'fab--busy' : ''}`} onClick={() => locate(true)} title="Where am I?">
          🤠
        </button>
        <button
          className={`fab fab--wide ${roads ? 'fab--on' : ''}`}
          onClick={() => setRoads((r) => !r)}
          title="Show or hide roads"
          aria-pressed={roads}
        >
          🛤️ Roads {roads ? 'on' : 'off'}
        </button>
        <button
          className={`fab fab--wide ${fog ? 'fab--on' : ''}`}
          onClick={() => setFog((v) => !v)}
          title="Fog of war: the map clears around places you've been"
          aria-pressed={fog}
        >
          🌫️ Fog {fog ? 'on' : 'off'}
        </button>
        <div className="seg seg--grid" role="group" aria-label="What to show">
          <button className={kind === 'all' ? 'on' : ''} onClick={() => setShow('all')} title="Show everything">
            ✦ All
          </button>
          {FILTER_KINDS.map((k) => (
            <button
              key={k}
              className={kind === k ? 'on' : ''}
              onClick={() => setShow(k)}
              title={`${KINDS[k].label} only (${countOf(k)})`}
            >
              {KINDS[k].emoji}
            </button>
          ))}
        </div>
        <button className="fab fab--wide" onClick={() => setStyle(nextStyle)} title="Change map style">
          {STYLES[nextStyle].label}
        </button>
      </div>

      {!selected && (
        <button className="surprise" onClick={surprise}>
          🧭 {me ? 'Lead me to the nearest one!' : 'Point me somewhere new!'}
        </button>
      )}

      {selected && (
        <FountainCard
          key={selected.id}
          fountain={selected}
          visit={visits[selected.id]}
          me={me}
          onClose={() => setSelected(null)}
          onCheckIn={checkIn}
          onLocate={() => locate(false)}
          onUnchart={unchart}
        />
      )}

      {showList && (
        <ListPanel
          key={listTab}
          initialTab={listTab}
          fountains={shown}
          unmapped={mysteries}
          riddles={RIDDLES}
          riddleState={riddleState}
          riddlePins={riddlePins}
          visits={visits}
          me={me}
          onPick={pick}
          onFound={(n) => setCharting(n)}
          onRiddleHint={riddleHint}
          onRiddleReveal={riddleReveal}
          onRiddleCheck={riddleCheck}
          onClose={() => setShowList(false)}
        />
      )}

      {charting && (
        <ChartModal
          item={charting}
          me={me}
          locating={locating}
          onLocate={() => locate(false)}
          onChart={chartMystery}
          onClose={() => setCharting(null)}
        />
      )}

      {showAccount && (
        <AccountModal
          user={user}
          sync={sync}
          notice={accountNotice}
          onClose={() => {
            setShowAccount(false);
            setAccountNotice(null);
          }}
        />
      )}

      {party > 0 && <Confetti key={party} />}

      {showWelcome && (
        <div className="welcome" onClick={closeWelcome}>
          <div className="welcome__card" onClick={(e) => e.stopPropagation()}>
            <div className="welcome__splash">⛲</div>
            <p className="welcome__kicker">★ A Kansas City Expedition ★</p>
            <h2>Howdy, explorer!</h2>
            <p>
              Hundreds of treasures are hidden all over this town: fountains, statues, old plaques, ghostly painted
              signs, secret lookouts and tiny libraries. Some are famous. Some are tucked away where hardly anyone
              looks.
            </p>
            <ul>
              <li>🗺️ {fountains.length - riddlePins.length} treasures on the map, from ⛲ fountains to 👻 ghost signs</li>
              <li>🌫️ The fog lifts wherever you've actually been. How much of KC can you uncover?</li>
              <li>🤠 Ride out, find one, and <b>stake your claim</b> to turn its mark into gold</li>
              <li>🧩 {RIDDLES.length} riddles lead to secret spots that aren't on the map at all</li>
              <li>❓ {unmapped.length} mysteries have no location. Find one, photograph it, and pin it yourself.</li>
            </ul>
            <button className="btn btn--primary btn--big" onClick={closeWelcome}>Saddle up! 🐎</button>
          </div>
        </div>
      )}
    </div>
  );
}
