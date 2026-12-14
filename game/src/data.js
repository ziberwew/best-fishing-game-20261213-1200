// Lantern Tide — content tables: 24 species, 4 fishing spots, 4 weathers,
// 4 day phases, 5 rods, 6 baits and a 12-quest festival ledger.
// Every species carries its own colours and pattern so a fish on the line
// reads as itself, and its spot / phase / depth / bait affinities are the
// bite table the player learns to read.

export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  sky: ['#2e4a6b', '#e8a56b'], sun: 0.16, glow: '#ffb37a' },
  { id: 'noon',  name: 'Noon',  sky: ['#3d7ea6', '#bfe3e0'], sun: 0.52, glow: '#fff3c4' },
  { id: 'dusk',  name: 'Dusk',  sky: ['#3a3560', '#e2703a'], sun: 0.84, glow: '#ff9a5c' },
  { id: 'night', name: 'Night', sky: ['#0b1830', '#274b63'], sun: 0.30, glow: '#dfe9ff' },
];

export const WEATHERS = [
  { id: 'clear',  name: 'Clear',       bite: 1.0,  rare: 1.0, wind: 0.4, note: 'Calm water, honest bites.' },
  { id: 'rain',   name: 'Soft rain',   bite: 1.35, rare: 1.1, wind: 0.7, note: 'Rain rings hide the bobber — watch the line.' },
  { id: 'fog',    name: 'Sea fog',     bite: 0.85, rare: 1.7, wind: 0.2, note: 'Fog brings the shy ones close.' },
  { id: 'golden', name: 'Golden hour', bite: 1.15, rare: 2.1, wind: 0.5, note: 'Amber light: rare fish feed boldly.' },
];

export const SPOTS = [
  { id: 'pier',  name: 'Lantern Pier',    unlock: 0,   depth: 'Shallow shelf', accent: '#ffb37a',
    blurb: 'Paper lanterns, patient gulls, forgiving fish.' },
  { id: 'marsh', name: 'Reed Marsh',      unlock: 150, depth: 'Weed beds',     accent: '#9fd08a',
    blurb: 'Reeds hide ambush hunters and fat bottom-feeders.' },
  { id: 'reef',  name: 'Sunken Bell Reef',unlock: 420, depth: 'Bell tower deep', accent: '#7fd4c1',
    blurb: 'A drowned bell tolls under the coral. Strong fish.' },
  { id: 'deep',  name: 'Moonlit Deep',    unlock: 900, depth: 'Open dark',     accent: '#b7a6ff',
    blurb: 'Lantern light only. Whatever rises, rises hungry.' },
];

// rarity 1 common .. 5 legendary; depth 0 surface, 1 mid, 2 deep;
// fight = stamina, surge = how hard it runs against the line.
const S = (id, name, spot, phases, depth, rarity, kg, price, fight, surge, bait, body, belly, fin, pattern) =>
  ({ id, name, spot, phases, depth, rarity, kg, price, fight, surge, bait, body, belly, fin, pattern });

export const SPECIES = [
  S('sprat',   'Lantern Sprat',    'pier',  ['dawn','noon','dusk'],        0, 1, [0.1,0.5],   6,   22, 0.6, 'crumb',  '#c8d6d2', '#f4efe2', '#e8a56b', 'stripe'),
  S('perch',   'Amber Perch',      'pier',  ['dawn','noon','dusk','night'],1, 1, [0.4,1.6],   14,  38, 0.9, 'worm',   '#d9903f', '#f7e3b8', '#8a4b1f', 'bars'),
  S('mullet',  'Paper Mullet',     'pier',  ['noon','dusk'],               0, 1, [0.5,2.2],   16,  44, 1.1, 'crumb',  '#9fb8b5', '#eef3ec', '#5d7f7a', 'plain'),
  S('goby',    'Ink Goby',         'pier',  ['dusk','night'],              2, 2, [0.2,0.9],   26,  40, 0.8, 'worm',   '#3c4a63', '#a8b6cc', '#1f2a3d', 'spots'),
  S('koi',     'Festival Koi',     'pier',  ['dawn','dusk'],               1, 3, [1.2,4.5],   85,  70, 1.3, 'dough',  '#f2ead8', '#fffaf0', '#d94f30', 'patch'),
  S('catfish', 'Whisker Catfish',  'marsh', ['dusk','night'],              2, 2, [1.5,6.0],   48,  86, 1.5, 'worm',   '#5a6274', '#c9cfda', '#333a4a', 'plain'),
  S('pike',    'Reed Pike',        'marsh', ['dawn','noon'],               1, 3, [2.0,7.5],   78,  96, 1.9, 'minnow', '#6d8f4e', '#e6eec9', '#3e5a28', 'spots'),
  S('tench',   'Golden Tench',     'marsh', ['dawn','dusk'],               2, 2, [0.8,3.2],   42,  58, 1.1, 'dough',  '#b58a3c', '#f3dfae', '#7a5a1e', 'plain'),
  S('eel',     'Marsh Ribbon Eel', 'marsh', ['night'],                     1, 3, [0.6,2.8],   66,  82, 1.6, 'worm',   '#2f6f5e', '#bfe3d2', '#17453a', 'stripe'),
  S('frogfish','Bell Frogfish',    'marsh', ['noon','dusk'],               2, 4, [0.4,1.4],   150, 74, 1.2, 'minnow', '#7a9a3d', '#e8f0c0', '#4a6420', 'patch'),
  S('snapper', 'Coral Snapper',    'reef',  ['dawn','noon','dusk'],        1, 2, [1.0,4.0],   55,  78, 1.4, 'shrimp', '#d95f4b', '#f9dcc8', '#93321f', 'stripe'),
  S('grouper', 'Bell Grouper',     'reef',  ['noon','dusk','night'],       2, 3, [3.0,11.0],  110, 128, 1.8, 'shrimp', '#6b5a8a', '#d8cdea', '#40335c', 'spots'),
  S('trevally','Silver Trevally',  'reef',  ['dawn','noon'],               0, 3, [1.5,6.5],   92, 104, 2.1, 'minnow', '#b9c9d4', '#f2f7f9', '#6d8a99', 'plain'),
  S('lionfish','Ember Lionfish',   'reef',  ['dusk','night'],              1, 4, [0.5,1.8],   175, 88, 1.3, 'shrimp', '#a63d2a', '#f6e3d0', '#5e1f12', 'bars'),
  S('turtle',  'Old Bell Turtle',  'reef',  ['dawn','noon','dusk','night'],2, 4, [6.0,18.0],  210, 160, 1.4, 'dough',  '#4e7a5a', '#d9e8c9', '#2c4a34', 'patch'),
  S('mackerel','Moon Mackerel',    'deep',  ['night','dawn'],              0, 2, [0.8,3.5],   60,  84, 1.7, 'minnow', '#4a7fa5', '#dceef5', '#274b63', 'bars'),
  S('tuna',    'Lantern Tuna',     'deep',  ['dawn','noon','dusk'],        1, 3, [5.0,22.0],  160, 150, 2.2, 'minnow', '#2e5f7a', '#cfe6ee', '#17394d', 'stripe'),
  S('sword',   'Dusk Swordfish',   'deep',  ['dusk','night'],              1, 4, [8.0,30.0],  260, 185, 2.4, 'minnow', '#54648c', '#d5ddef', '#2c3757', 'plain'),
  S('angler',  'Lantern Angler',   'deep',  ['night'],                     2, 4, [1.0,4.0],   240, 120, 1.6, 'shrimp', '#26324a', '#8fa3c4', '#101827', 'spots'),
  S('ray',     'Velvet Ray',       'deep',  ['dusk','night'],              2, 3, [4.0,16.0],  145, 140, 1.9, 'shrimp', '#6a5a7a', '#e2d8ea', '#3d3249', 'spots'),
  S('salmon',  'Ember Salmon',     'pier',  ['dawn'],                      1, 3, [1.5,5.5],   95,  92, 1.8, 'shrimp', '#c96a4a', '#f6ddc9', '#7a3a24', 'spots'),
  S('bass',    'Marsh Bass',       'marsh', ['dawn','dusk','night'],       1, 2, [0.9,3.8],   44,  72, 1.5, 'minnow', '#5d7a4a', '#e4ecc9', '#33471f', 'stripe'),
  S('clown',   'Bell Clownfish',   'reef',  ['noon'],                      0, 3, [0.1,0.4],   70,  30, 0.7, 'crumb',  '#e8873a', '#fff4e0', '#b85a1a', 'bars'),
  S('oldkoi',  'The Old Lantern Koi','deep',['night'],                    1, 5, [9.0,14.0],  600, 230, 2.0, 'dough',  '#f7ead0', '#fffaf0', '#e8a13a', 'patch'),
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Cane',    price: 0,    power: 1.0,  line: 1.0,  drag: 1.0,  note: 'Grandfather\u2019s cane. Honest.' },
  { id: 'willow', name: 'Willow Flex',    price: 120,  power: 1.25, line: 1.15, drag: 1.35, note: 'Drag specialist: forgives runner surges.' },
  { id: 'carbon', name: 'Carbon Heron',   price: 340,  power: 1.56, line: 1.2,  drag: 1.45, note: 'Power specialist: hauls divers up fast, thinner line.' },
  { id: 'bell',   name: 'Bell-Tower Rod', price: 750,  power: 1.9,  line: 1.75, drag: 1.6,  note: 'Line specialist: heavies cannot snap it easily.' },
  { id: 'moon',   name: 'Moonthread Rod', price: 1500, power: 2.3,  line: 1.9,  drag: 2.1,  note: 'Strung with light. Nearly.' },
];

export const BAITS = [
  { id: 'crumb',  name: 'Lantern Crumbs', price: 2,  note: 'Surface grazers love them.' },
  { id: 'worm',   name: 'Marsh Worms',    price: 4,  note: 'Bottom-feeders cannot resist.' },
  { id: 'dough',  name: 'Honey Dough',    price: 6,  note: 'Koi, tench and old legends.' },
  { id: 'minnow', name: 'Glass Minnows',  price: 8,  note: 'For hunters that chase.' },
  { id: 'shrimp', name: 'Ember Shrimp',   price: 10, note: 'Reef and deep-water favourite.' },
];

export const QUESTS = [
  { id: 'q1',  name: 'First Light',      text: 'Land 3 fish in one day',            goal: 3,   metric: 'dayCatch',   reward: 40 },
  { id: 'q2',  name: 'Perch Supper',     text: 'Catch 4 Amber Perch',               goal: 4,   metric: 'perch',      reward: 60 },
  { id: 'q3',  name: 'Perfect Hands',    text: 'Hook 5 fish perfectly',             goal: 5,   metric: 'perfect',    reward: 90 },
  { id: 'q4',  name: 'Heavy Basket',     text: 'Land a fish over 5 kg',             goal: 5,   metric: 'heaviest',   reward: 80 },
  { id: 'q5',  name: 'Journal Keeper',   text: 'Record 8 species in the journal',   goal: 8,   metric: 'species',    reward: 120 },
  { id: 'q6',  name: 'Marsh Walker',     text: 'Catch 3 fish in the Reed Marsh',    goal: 3,   metric: 'marshCatch', reward: 90 },
  { id: 'q7',  name: 'Rare Air',         text: 'Land a rarity-4 fish',              goal: 1,   metric: 'rare4',      reward: 150 },
  { id: 'q8',  name: 'Bell Ringer',      text: 'Catch 3 fish at Sunken Bell Reef',  goal: 3,   metric: 'reefCatch',  reward: 160 },
  { id: 'q9',  name: 'Night Watch',      text: 'Catch 4 fish at night',             goal: 4,   metric: 'nightCatch', reward: 140 },
  { id: 'q10', name: 'Full Ledger',      text: 'Earn 1,200 coins in total',         goal: 1200,metric: 'earned',     reward: 200 },
  { id: 'q11', name: 'Deep Reader',      text: 'Record 16 species in the journal',  goal: 16,  metric: 'species',    reward: 300 },
  { id: 'q12', name: 'The Old One',      text: 'Land The Old Lantern Koi',          goal: 1,   metric: 'oldkoi',     reward: 500 },
];

export const DAY_QUOTAS = [190, 400, 680];   // coins of catch value per festival day
export const CASTS_PER_DAY = 14;
export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['', '#b9c9c2', '#8fd08a', '#6db3e8', '#c792ea', '#ffcf5c'];
