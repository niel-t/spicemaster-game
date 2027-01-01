import { horn as carHorn } from './carsound.js';
// Verkeer dat terugpraat (2026-12-05, Tristan: "traffic reacts to the player"). The street's drivers, cyclists and walkers
// notice Eddy: they brake when he pulls out or comes the wrong way down their lane, honk when he blocks them (short at
// first, then the long angry one), squeeze round a van that is not moving, shout back when he leans on his claxon, stop
// to gawk at a crash and get out their phones. Amsterdam manners: loud, fast, a bit rude, never quite violent.
// Shared by js/straatleven.js (the Komijnstraat and the districts) and js/main.js updateStreet (the kade).

const pk = (a) => a[Math.floor(Math.random() * a.length)];
export const pick = pk;

// what the drivers say, in rising order of annoyance
export const LINES = {
  wait: ['Toet!', 'Hallo?', 'Eh... groen hoor.', 'Kom op, joh.', 'Rij je nog of hoe zit het?'],
  angry: ['Doorrijden, man!', 'Wat doe je nou, mafkees?', 'Ga toch fietsen!', 'Hé kaaskop, aan de kant!', 'Sta je te slapen of zo?', 'Dit is een weg, geen parkeerplaats!', 'Pannenkoek!'],
  furious: ['TERING, OPZOUTEN!', 'Rij door, malloot!', 'Ik heb geen hele dag, ouwe!', 'Klootzak! Aan de kant!', 'Godverdomme, man!', 'Ga in je eigen straat staan!', 'Ben je nou helemaal van de pot gerukt?!'],
  cut: ['Kijk uit, gek!', 'Wow wow WOW!', 'Voorrang, sukkel!', 'Kun je niet kijken?!', 'Jezus, man!', 'Rechts gaat voor, malloot!'],
  ghost: ['SPOOKRIJDER!', 'Verkeerde kant, gek!', 'Je rijdt tegen het verkeer in!', 'Wat doe jij aan deze kant?!'],
  nearMiss: ['Dat scheelde een haar!', 'Rustig aan, cowboy!', 'Hé! Mijn spiegel!', 'Maniak!', 'Dit is geen snelweg, hè!'],
  honkBack: ['Ja ja, rustig!', 'Toeter zelf, eikel!', 'Ik hoor je wel, hoor!', 'Wat nou, toet?', 'Doe effe normaal!', 'TOET TERUG!', 'Zelf een toeter.'],
  honkSpam: ['Ben je gek geworden?!', 'Hou op met dat getoeter!', 'Je claxon is stuk zeker? Nee? Hou dan op!', 'De hele buurt hoort je, man!'],
  hurry: ['Jaha, ik ga al!', 'Rustig, ik rij al!', 'Oké oké!', 'Pff, haast hè?'],
  swerve: ['Pfff... dan maar zo.', 'Lekker geparkeerd, vriend!', 'Fout parkeerder!', 'Midden op de weg, ja hoor.', 'Moet ik er nou omheen?!'],
  crash: ['MIJN AUTO!', 'Ben je nou helemaal?!', 'Verzekering! Nu!', 'Dat gaat je geld kosten!', 'Ik bel de politie!', 'Mijn lease-auto!'],
  gawk: ['Ongeluk!', 'Ik film alles, hè!', 'Bel 112!', 'Hoe dan?!', 'Dat was die bestelbus!', 'Altijd die busjes.', 'Moet je zien!'],
  startle: ['Schrik!', 'Hé!', 'Jezus!', 'Wat moet je?!', 'Hou op, man!', 'Ik sta op de stoep, hoor!'],
  bike: ['TRING TRING!', 'Fietspad, hè?!', 'Kijk uit, joh!', 'Van het fietspad af, gek!', 'Dit is een FIETSpad!', 'Lekker parkeren op het fietspad, ja!'],
  bikeHonk: ['TRING! Selber!', 'Toeter niet zo, ik fiets al!', 'Rot op met je busje!', 'Ja, en?!'],
};

// a car horn somewhere in the street: louder close by, each car its own pitch, the long one when they've had enough
export function horn(beep, d, long = false, hz = 1) {
  if (carHorn) return carHorn(d, { long, hz }); // a real car horn (js/carsound.js); the beeps below only if audio never got bound
  const v = 0.045 * Math.max(0, 1 - d / 48); if (v < 0.004 || !beep) return;
  const a = 415 * hz, b = 349 * hz;
  if (long) { beep(a, 0.9, 'square', v); beep(b, 0.9, 'square', v * 0.8); return; }
  beep(a, 0.26, 'square', v); setTimeout(() => beep(b, 0.34, 'square', v), 150);
}

// Rare horns (2026-12-08, Tristan: the traffic honked way too much). Every AI horn now asks mayHonk(reason) first: one
// horn in the whole town at a time with a gap after it (shorter for a real crash), and a cap of four a minute (six with
// crashes). Callers only ask for a real reason: Eddy blocking them for a long while, a near crash, a head-on, a crash.
// Eddy's own claxon never goes through here.
const GAP = { crash: 2.5, near: 5, cut: 5, block: 9, back: 12, gawk: 15 };
let lastAI = -1e9, recent = [];
export function mayHonk(reason = 'block') {
  const now = performance.now() / 1000; recent = recent.filter((t) => now - t < 60);
  if (recent.length >= (reason === 'crash' ? 6 : 4) || now - lastAI < (GAP[reason] || 9)) return false;
  lastAI = now; recent.push(now); return true;
}
// an AI driver's horn, through the gate; true when it sounded
export function aiHorn(beep, d, long, hz, reason) { if (d > 45 || !mayHonk(reason)) return false; horn(beep, d, long, hz); return true; }
export const honkLog = () => recent.slice(); // test hook

// Eddy at the wheel coming across our lane in the next ~1.6 s (pulling out of a bay, out of a side street, a U-turn), or
// straight at us in our lane (the wrong side): how far ahead it happens, or Infinity. E = { x, z, v, h, car }.
// px, pz: our position; dir: +1 east / -1 west; v: our speed; half, hw: our half length and half width
export function conflict(E, px, pz, dir, v, half, hw) {
  if (!E || !E.car || Math.abs(E.v) < 0.8) return { d: Infinity };
  const vx = Math.sin(E.h) * E.v, vz = Math.cos(E.h) * E.v;
  const ghost = Math.abs(E.z - pz) < hw + 1.0 && vx * dir < -2 && (E.x - px) * dir > 0; // in our lane, coming at us
  if (ghost) return { d: (E.x - px) * dir, ghost: true };
  if ((E.x - px) * dir < -half - 1) return { d: Infinity }; // he is still behind us: coming out of the bend at the gate he is not cutting across (2027-01-01: the car in front stood on its brakes there)
  if (Math.abs(vz) < 1.2) return { d: Infinity }; // only a car moving across the lanes cuts us off
  for (let t = 0.2; t <= 1.6; t += 0.2) {
    const ex = E.x + vx * t, ez = E.z + vz * t, d = (ex - px) * dir;
    if (Math.abs(ez - pz) < hw + 1.1 && d > half - 0.5 && d < 26 && d - v * t < half + 4) return { d };
  }
  return { d: Infinity };
}
// a horn sounding at (x, z): who hears it (honk spam is counted by the caller)
export const near = (ax, az, bx, bz, r) => (ax - bx) ** 2 + (az - bz) ** 2 < r * r;
