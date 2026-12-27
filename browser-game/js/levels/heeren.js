// Shared bits for the Den Kaas levels (js/denkaas.js): De Nette Heeren. Blazers, chinos, loafers without socks. They hit with a hockey
// stick and apologise. Two hits each, like everybody who can afford a good tailor. De Beller is one of them (js/specialists.js 'bel'):
// def.bel lists the spawn cells he can be picked from.
// Spread into a level def: { ...HEEREN, id: ..., ... }.
export const HEEREN = {
  faction: 'DE NETTE HEEREN', factionName: 'Nette Heeren',
  foeHp: 2, foeCap: 0xf2efe6,
  foeLooks: [ // navy, bottle green, burgundy and camel over beige and white trousers
    { front: '#1c2c4e', shirt: 0x1c2c4e, pants: 0xc8b48a }, { front: '#24482c', shirt: 0x24482c, pants: 0xe8e2d0 },
    { front: '#6a1e2a', shirt: 0x6a1e2a, pants: 0xc8b48a }, { front: '#b89a6a', shirt: 0xb89a6a, pants: 0x2a3448 },
  ],
  alertLines: ['Pardon?!', 'Heeft u een reservering?', 'Dit is een besloten gezelschap!', 'Meneer draagt SNEAKERS!', 'Hoogst ongebruikelijk!', 'Is dat die specerijenman?', 'Ik ga hier een brief over schrijven!'],
  argueLines: [['Een Pomerol bij vis, Olivier?', 'Het is een VRIJE keuze, Willem.'], ['U staat in mijn lijn.', 'Ik stá niet, ik wacht.'], ['Dat was een mulligan.', 'Dat was je vijfde mulligan.'], ['Mijn zoon hockeyt bij Klein Zwitserland.', 'De mijne OOK. Wat toevallig.']],
  batBy: 'Beaten with a hockey stick. He said sorry first.',
};
export const HEER_FLOORS = {
  klinker: (g) => { g.fillStyle = '#6a5a50'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < 64; x += 16) { g.fillStyle = ['#8a6a5a', '#7e6052', '#94746a'][((x + 64) / 8 + y) % 3 | 0]; g.fillRect(x + 1, y + 1, 14, 6); } },
  visgraat: (g) => { g.fillStyle = '#6a4424'; g.fillRect(0, 0, 64, 64); for (let y = -16; y < 64; y += 8) for (let x = 0; x < 64; x += 16) { g.fillStyle = ['#a8743e', '#966434', '#b88248'][((x / 16) + (y / 8) + 9) % 3 | 0]; g.save(); g.translate(x + 8, y + 8); g.rotate((x / 16) % 2 ? 0.785 : -0.785); g.fillRect(-9, -2.6, 18, 5.2); g.restore(); } },
  marmer: (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#f0ece2' : '#2a2e34'; g.fillRect(x * 32, y * 32, 32, 32); } g.strokeStyle = 'rgba(140,140,150,.35)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(i * 11, 0); g.lineTo(i * 9 + 12, 64); g.stroke(); } },
  tapijt: (g) => { g.fillStyle = '#5a1420'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#c89a4a'; g.lineWidth = 1.5; for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.closePath(); g.stroke(); } g.fillStyle = '#c89a4a'; for (const [x, y] of [[48, 16], [16, 48]]) g.fillRect(x - 2, y - 2, 4, 4); },
  kelder: (g) => { g.fillStyle = '#5a5248'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.16})`; g.fillRect(Math.random() * 64, Math.random() * 64, 4, 3); } },
  gras: (g) => { g.fillStyle = '#4f8a3e'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,210,.07)'; g.fillRect(0, 0, 32, 64); for (let i = 0; i < 420; i++) { g.fillStyle = ['rgba(30,70,20,.2)', 'rgba(170,210,110,.16)'][i % 2]; g.fillRect(Math.random() * 64, Math.random() * 64, 1.5, 3); } },
  green: (g) => { g.fillStyle = '#6cb04c'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,220,.1)'; for (const [x, y] of [[0, 0], [32, 32]]) g.fillRect(x, y, 32, 32); },
  grind: (g) => { g.fillStyle = '#b8a888'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 420; i++) { g.fillStyle = ['#a89878', '#d0c4a8', '#8a7c62'][i % 3]; g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } },
};
// a sign helper every Den Kaas level uses: cream on bottle green, brass capitals
export const signer = ({ THREE, root, OX, Z0, signTex }) => (t, w, h, x, y, z, bg = '#1f3a2a', fg = '#e8d8a8', size = 50, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex([{ t, size }], bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(OX + x, y, Z0 + z); m.rotation.y = ry; root.add(m); return m; };
