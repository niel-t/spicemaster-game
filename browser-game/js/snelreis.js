// Snelreis (2026-12-07, Tristan: "fast travel to locations as an alternative to driving the A10 and the S roads, the price
// scales with the distance"). Garage Mo's chauffeur drives the Oofmobiel while Eddy naps in the passenger seat: no ring to
// drive, no flitsers, no snelweg politie. It costs Wilders by the kilometre and a little time on the clock, and it is never
// the day's paid delivery run (that one you drive yourself). Offered at the A10 oprit at home, at every district's oprit, and
// on the PC map next to "Wijs de weg". Raids that can't happen today are refused before the trip, like the drive (main.js).
// The ride itself is js/rit.js with o.jump: a district or home arrives at once, Schiptagat and Almere start just before
// their afrit, because the forecourt and the hall are part of the A4 / A6 stretch.
import { ringTrip, RING_LEN } from './kaasgeo.js';
import { M } from './schaal.js';

export const RING_KM = 32; // the real A10 is 32 km round; the map's ring is scaled to it for the fare
export const LEG = { air: 9, almere: 24, haag: 38.4 }; // past the knooppunt: the A4 to Schiptagat, the A6 over the IJmeer to Almere, the rest of the A4 to Den Kaas (its map line counts as road too)
export const START = 3, PER_KM = 1.4; // instap + per km, in real euros; x M like every fixed amount (js/schaal.js)

// from / to: a district key from js/wijk.js WIJKEN, or 'home' (Kipkruidenkwartier)
export function km(to, from = 'home') {
  if (to === from) return 0;
  const t = ringTrip(to, from);
  if (to === 'bazaar' || from === 'bazaar') return Math.max(2, (t.units + t.roadUnits) * RING_KM / RING_LEN + 14); // the A9 past the steelworks
  if ((to === 'haag' && from === 'air') || (to === 'air' && from === 'haag')) return LEG.haag; // Schiptagat lies on the way
  return Math.max(2, (t.units + t.roadUnits) * RING_KM / RING_LEN + (LEG[to] || 0) + (LEG[from] || 0));
}
let fareMul = () => 1; export const setFareMul = (f) => { fareMul = f; }; // Rijden perk Chauffeurskorting (js/vaardigheden.js, set in main.js)
export const fare = (k) => Math.max(5, Math.round((M * (START + PER_KM * k) * fareMul()) / 5) * 5);
export const hours = (k) => Math.round((0.25 + k / 45) * 4) / 4; // ~45 km/u door to door, in quarter hours on the klok
export function quote(to, from = 'home') { const k = km(to, from); return { to, from, km: k, w: fare(k), h: hours(k) }; }
export const label = (q) => `${Math.round(q.km)} km · W ${q.w.toLocaleString('nl-NL')} · ${Math.round(q.h * 60)} min`;
