// Saving and loading (moved out of main.js 2026-12-06, step 3 of the lead developer's audit in the agent vault).
// One place for the save key, the save format version, which state fields are saved, and the upgrades an older save
// goes through. main.js still decides when to save and rebuilds the scene from a save (applySave).
//
//   Fields     registerSave('henk', 'zaak') adds state fields to the save. A field that is never registered resets on
//              every reload: that is how nine fields were lost until 2026-12-06. main.js registers the long list; a new
//              module can register its own field next to the code that writes it.
//   Version    SAVE_VER is written into every save as d.v. Each upgrade in UPGRADES runs once on a save whose v is below
//              its `to`; the next save is written at the new version, so loading it again changes nothing.
//   Rescale    the bulk rescale (state.schaal, js/schaal.js) keeps its own counter: it is a game-balance change, not a
//              format change, and main.js runs it after the fields are restored.

export const SAVE_KEY = 'spiceMasterEddy.save';
export const SAVE_VER = 2;

// three save slots (2026-12-24). Slot 1 is the old key, so a save from before the slots is simply slot 1. One slot is
// active (the game being played) and everything below reads and writes that one; the title menu picks it.
export const SLOTS = [1, 2, 3];
const SLOT_KEY = 'spiceMasterEddy.slot';
export const slotKey = (n) => (n > 1 ? SAVE_KEY + n : SAVE_KEY);
let slot = 1;
export const activeSlot = () => slot;
export function setSlot(n, storage) { slot = SLOTS.includes(n) ? n : 1; try { store(storage).setItem(SLOT_KEY, String(slot)); } catch (e) { /* storage blocked */ } return slot; }
// what is in each slot: { n, d: the save or null, broken: something is there but it can't be read }
export function listSlots(storage) { return SLOTS.map((n) => { const d = readSave(storage, n); let raw = null; try { raw = store(storage).getItem(slotKey(n)); } catch (e) { /* storage blocked */ } return { n, d, broken: !d && !!raw }; }); }
// at the title: the slot played last, or else the newest save
export function lastSlot(storage) {
  let n = 0; try { n = +store(storage).getItem(SLOT_KEY) || 0; } catch (e) { /* storage blocked */ }
  const have = listSlots(storage).filter((s) => s.d); if (!have.length) return (slot = 1);
  return (slot = have.some((s) => s.n === n) ? n : have.sort((a, b) => (b.d.at || 0) - (a.d.at || 0))[0].n);
}

const FIELDS = new Set();
export function registerSave(...names) { for (const n of names.flat()) FIELDS.add(n); }
export const saveFields = () => [...FIELDS];

// upgrades on the raw save text (before JSON.parse), oldest first
const UPGRADES = [
  { to: 2, why: 'district renames: De Natte Worst became Kipkruidenkwartier (2026-11), Oud-Vettenburg became Oude Kaaswijk (2026-12); ids like vettenburg stay',
    raw: (t) => t.replace(/(De |de )?Natte Worst/g, 'Kipkruidenkwartier').replace(/Oud-Vettenburg/g, 'Oude Kaaswijk').replace(/OUD-VETTENBURG/g, 'OUDE KAASWIJK').replace(/Vettenburgerweg/g, 'Kaaswijkerweg') },
];

const valid = (d) => (d && typeof d === 'object' && d.state && typeof d.state === 'object' ? d : null);

// the save as an object, upgraded to SAVE_VER, or null (none, unreadable or blocked storage)
// (storage is looked up inside the try: with site data blocked, merely touching window.localStorage throws SecurityError,
// and as a default parameter that ran before the try and stopped main.js at load)
const store = (s) => s || window.localStorage;
export function readSave(storage, n = slot) {
  try {
    let raw = store(storage).getItem(slotKey(n)); if (!raw) return null;
    let d = valid(JSON.parse(raw)); if (!d) return null;
    const from = +d.v || 1;
    for (const u of UPGRADES) if (from < u.to && u.raw) { raw = u.raw(raw); d = valid(JSON.parse(raw)); if (!d) return null; }
    return d;
  } catch (e) { return null; }
}
export function writeSaveData(d, storage) { try { store(storage).setItem(slotKey(slot), JSON.stringify(d)); return true; } catch (e) { return false; } }
export function clearSaveData(storage) { try { store(storage).removeItem(slotKey(slot)); } catch (e) { /* storage blocked */ } }

// the registered fields of state, on top of `base` (what the last save held, so fields an older build wrote are kept)
export function snapshot(state, base = {}) { const st = { ...base }; for (const k of FIELDS) if (state[k] !== undefined) st[k] = state[k]; return st; }
// copy the registered fields of a saved state back, except the ones main.js rebuilds itself
export function restore(state, s, skip = []) { for (const k of FIELDS) if (s[k] !== undefined && !skip.includes(k)) state[k] = s[k]; }

// for the test hook and dev/saves.html: the registered fields whose saved copy differs from the live state
export function diffFields(state, saved) {
  return saveFields().filter((k) => state[k] !== undefined && !(state[k] instanceof Set) && JSON.stringify(state[k]) !== JSON.stringify(saved[k]));
}
