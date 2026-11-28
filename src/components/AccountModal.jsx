import { useState } from 'react';
import { deleteAccount, sendSignInLink, signOut } from '../lib/cloud.js';

const SYNC_TEXT = {
  loading: '🔄 Loading your saved progress…',
  saving: '🔄 Saving…',
  saved: '☁️ All progress saved to your account',
  error: "⚠️ Couldn't reach the save vault. We'll keep trying, and nothing is lost on this device.",
};

export default function AccountModal({ user, sync, notice, onClose }) {
  const [email, setEmail] = useState('');
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function send(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sendSignInLink(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again in a minute.');
    }
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteAccount(user.id);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="welcome" onClick={onClose}>
      <div className="welcome__card account" onClick={(e) => e.stopPropagation()}>
        <button className="card__close" onClick={onClose} aria-label="Close">✕</button>
        <p className="welcome__kicker">★ Explorer's Ledger ★</p>

        {user ? (
          <>
            <h2>You're signed in</h2>
            <p className="account__email">✉️ {user.email}</p>
            <div className={`chart__where ${sync === 'saved' ? 'chart__where--ok' : ''}`}>{SYNC_TEXT[sync] || SYNC_TEXT.saved}</div>
            <p>Your stars, riddles, fog and mystery pins follow you to any phone or computer you sign in on.</p>
            {error && <div className="toast toast--info">{error}</div>}
            <button className="btn btn--big" onClick={() => signOut().then(onClose)}>
              👋 Sign out
            </button>
            {!confirmDelete ? (
              <button className="linklike" onClick={() => setConfirmDelete(true)}>
                Delete my account
              </button>
            ) : (
              <div className="account__danger">
                <p>
                  This permanently deletes your account, saved progress and uploaded photos. It can't be undone.
                  (Progress on this device stays.)
                </p>
                <button className="btn" disabled={busy} onClick={remove}>
                  🗑️ Yes, delete everything
                </button>
                <button className="linklike" onClick={() => setConfirmDelete(false)}>
                  Never mind
                </button>
              </div>
            )}
          </>
        ) : sent ? (
          <>
            <h2>Check your email 📬</h2>
            <p>
              We sent a sign-in link to <b>{email}</b>. Open it on this device and you'll be signed in. Your progress so
              far comes with you.
            </p>
            <button className="linklike" onClick={() => setSent(false)}>
              Wrong email? Try again
            </button>
          </>
        ) : (
          <form onSubmit={send}>
            <h2>Save your progress</h2>
            <p>
              Sign in to keep your stars, riddles and mystery pins safe and use them on any device. No password
              needed. We'll email you a link.
            </p>
            {notice && <div className="toast toast--info">{notice}</div>}
            <input
              className="search account__input"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label className="account__check">
              <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
              <span>
                I am <b>18 or older</b>. Accounts are for adults only. Kids are welcome to explore with a grown-up
                using the grown-up's account.
              </span>
            </label>
            {error && <div className="toast toast--info">{error}</div>}
            <button className="btn btn--primary btn--big" type="submit" disabled={!adult || !email || busy}>
              {busy ? 'Sending…' : '✉️ Email me a sign-in link'}
            </button>
            <p className="chart__fine">
              You can keep playing without an account. Progress is then saved only on this device.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
