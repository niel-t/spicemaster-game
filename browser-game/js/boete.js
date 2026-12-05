// Boetes die meegroeien (2026-12-05, Tristan: "currency references should gradually get more"). Every fine in the game is
// written at its full Dutch amount (the CJIB flits tariff, a parking bekeuring, an arrest on the snelweg) and charged at a
// share of it that grows with Eddy's rank: a Hulpje with W 400 market days pays about a third, a Kruidenbaron the lot.
export const FINE_MUL = [0.35, 0.55, 0.8, 1, 1.15]; // Hulpje, Mengmeester, Kruidenhandelaar, Kruidenbaron, Spice Master
export const fineMul = (rank) => FINE_MUL[Math.max(0, Math.min(FINE_MUL.length - 1, rank | 0))];
export const scaleFine = (amt, rank) => Math.max(5, Math.round((amt * fineMul(rank)) / 5) * 5);
