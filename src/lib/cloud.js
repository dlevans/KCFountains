import { createClient } from '@supabase/supabase-js';

// The project URL and public (anon / publishable) key are meant to be in the website.
// The database rules in supabase/schema.sql are what keep each person's save private.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://esvypybubvtklxjxqwwj.supabase.co';
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_maqHytz7plxlbe1FPDHsqA_BrDYjpzY';

export const cloudEnabled = !!KEY;
export const supabase = cloudEnabled
  ? createClient(URL, KEY, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } })
  : null;

const BUCKET = 'photos';
const isAdult = (user) => user?.user_metadata?.adult === true;
export { isAdult };

// Email a one-tap sign-in link. Only sent once the person confirms they're 18+.
export async function sendSignInLink(email) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: window.location.origin + window.location.pathname,
      data: { adult: true, adult_confirmed_at: new Date().toISOString() },
    },
  });
  if (error) throw error;
}

export const signOut = () => supabase.auth.signOut();

// ---- Save game

export async function loadSave(userId) {
  const { data, error } = await supabase.from('saves').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // Photos live in a private bucket; get short-lived links to show them
  const pins = data.pins || [];
  const paths = pins.map((p) => p.photo?.path).filter(Boolean);
  if (paths.length) {
    const { data: urls } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 24 * 7);
    const byPath = Object.fromEntries((urls || []).map((u) => [u.path, u.signedUrl]));
    for (const p of pins) if (p.photo?.path) p.photo = { ...p.photo, src: byPath[p.photo.path] };
  }
  return { visits: data.visits || {}, riddles: data.riddles || {}, trail: data.trail || [], pins };
}

// Upload any photos that only exist on this phone, then write the save.
// Returns the pins with their storage paths filled in.
export async function writeSave(userId, { visits, riddles, trail, pins }) {
  const out = [];
  for (const p of pins) {
    let photo = p.photo || {};
    if (!photo.path && photo.src?.startsWith('data:')) {
      const path = `${userId}/${p.id}.jpg`;
      const blob = await (await fetch(photo.src)).blob();
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (error) throw error;
      photo = { ...photo, path };
    }
    out.push({ ...p, photo });
  }
  // Don't store the photo bytes or temporary links in the table itself
  const stored = out.map((p) => ({ ...p, photo: p.photo.path ? { path: p.photo.path } : undefined }));
  const { error } = await supabase
    .from('saves')
    .upsert({ user_id: userId, visits, riddles, trail, pins: stored, updated_at: new Date().toISOString() });
  if (error) throw error;
  return out;
}

export async function deletePhoto(path) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}

export async function deleteAccount(userId) {
  const { data: files } = await supabase.storage.from(BUCKET).list(userId, { limit: 1000 });
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`));
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await supabase.auth.signOut();
}

// ---- Combining this phone's progress with the cloud save (nothing is ever lost)

export function mergeSaves(local, cloud) {
  if (!cloud) return local;
  const visits = { ...cloud.visits };
  for (const [id, v] of Object.entries(local.visits)) {
    const c = visits[id];
    visits[id] = !c ? v : { at: c.at < v.at ? c.at : v.at, verified: c.verified || v.verified };
  }
  const riddles = { ...cloud.riddles };
  for (const [id, r] of Object.entries(local.riddles)) {
    const c = riddles[id] || {};
    riddles[id] = { hint: c.hint || r.hint, revealed: c.revealed || r.revealed, solved: c.solved || r.solved };
  }
  const seen = new Set();
  const trail = [...cloud.trail, ...local.trail]
    .filter(([a, b]) => {
      const k = a.toFixed(4) + ',' + b.toFixed(4);
      return !seen.has(k) && seen.add(k);
    })
    .slice(-3000);
  const pins = [...cloud.pins];
  for (const p of local.pins) {
    const i = pins.findIndex((c) => c.id === p.id);
    if (i < 0) pins.push(p);
    else if (p.photo?.src?.startsWith('data:')) pins[i] = { ...pins[i], photo: { ...pins[i].photo, src: p.photo.src } };
  }
  return { visits, riddles, trail, pins };
}
