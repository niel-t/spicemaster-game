// De schaal van de handel (2026-12-06, Tristan: "the spices are in bulk. The mixtures in the blue bags are 25 kilo. MOQ for
// the raw material is 100 kilo and goes up to tonnes with progression"; and the prices per kilo should sit right next to
// what everything else costs). One place for the two factors the economy was rescaled by, so they can be tuned:
//   K: kilos. Raw spice is bought by the 100 kg, a Naknik mixes ~100 kg a day, blends leave in 25 kg blue bags, clients
//      and warehouses take ten times what they used to. Prices per kilo did NOT change (they were already real money).
//   M: money for everything that isn't priced per kilo: upgrades, machines, houses, rewards, wages, rent, loot. Ten times
//      more kilos at the same price per kilo is ten times the income, so these follow. Fines are not in it: they were
//      already real Dutch amounts (js/boete.js scales them with rank instead), and neither is diesel per drive.
export const K = 10, M = 10;
// buying raw spice: the smallest order, and what each rank may order in one go (tonnes for a Kruidenbaron)
export const MOQ = 100;
export const BUY_STEPS = [[100, 0], [250, 0], [500, 1], [1000, 2], [2500, 3], [5000, 4]]; // [kg, minimum rank index]
export const SAVE_SCALE = 2; // state.schaal: saves from before the rescale get their money and stock multiplied once (main.js)
