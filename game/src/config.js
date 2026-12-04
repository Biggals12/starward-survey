// config.js — tuning and world data for STARWARD.
// One job: every number and name the game is built from, in one place.

export const TAU = Math.PI * 2;

// Canvas the game draws into (screenshots are taken at this size).
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Mission clock, in seconds of real play.
export const MISSION_TIME = 600;

// Ship tuning.
export const SHIP = {
  accel: 150,        // world units per second squared while thrusting
  rotate: 3.4,       // radians per second
  maxSpeed: 430,     // soft cap; drag holds the ship near this
  drag: 0.12,        // exponential drag per second
  brakeDrag: 1.6,    // extra drag while braking
  thrustFuel: 5.5,   // fuel per second while thrusting
  brakeFuel: 2.0,    // fuel per second while braking
  scanFuel: 1,       // fuel per scan ping
  radius: 11,        // collision radius
};

// Scan tuning.
export const SCAN = {
  maxRadius: 950,
  expandSpeed: 800,  // units per second
  cooldown: 4,       // seconds between pings
};

// Survey tuning.
export const SURVEY = {
  holdTime: 2.5,     // seconds holding E in range to finish a survey
  rangePad: 30,      // extra reach beyond a body's radius
};

// Damage and refuel.
export const DAMAGE = {
  asteroidHit: 12,
  invulnerable: 1.2, // seconds of grace after a hit
};
export const REFUEL = {
  rate: 10,          // fuel per second docked at Port Meridian
  dockRange: 130,    // units from the station
};

// The star at the middle of the map.
export const STAR = { name: 'Veyr', x: 0, y: 0, radius: 90 };

// Home station, where the mission starts and refuels happen.
export const HOME = {
  name: 'Port Meridian',
  orbit: 300,
  angle: 0,
  radius: 26,
};

// Planets, inner to outer. Angles are fixed so every seed reads the same map;
// the seed only moves the starfield, the asteroids and the surface detail.
export const PLANETS = [
  {
    id: 'cindral', name: 'Cindral', kind: 'Scorched rock',
    orbit: 520, angle: 0.6, radius: 44, color: '#c96a2e', dark: '#7a3a14',
    value: 10, fuel: 0,
    find: 'Ember glass dunes — silica fused by solar flares.',
  },
  {
    id: 'veyra', name: 'Veyra', kind: 'Ocean world',
    orbit: 920, angle: 2.4, radius: 60, color: '#2e6fc9', dark: '#173f78',
    value: 15, fuel: 6,
    find: 'Abyssal signal — a beacon sleeping under the ice shelf.',
  },
  {
    id: 'ostryn', name: 'Ostryn', kind: 'Desert ruins',
    orbit: 1360, angle: 4.1, radius: 52, color: '#c9a45e', dark: '#7d6432',
    value: 20, fuel: 0, reveals: 'choir',
    find: 'Ruins of the First Cartographers — a star chart etched in basalt.',
  },
  {
    id: 'kethra', name: 'Kethra', kind: 'Jungle world',
    orbit: 1860, angle: 5.5, radius: 68, color: '#4da64d', dark: '#2c5e2c',
    value: 25, fuel: 8,
    find: 'Canopy spores — bioluminescent, harmless, beautiful.',
  },
  {
    id: 'morvain', name: 'Morvain', kind: 'Ice world',
    orbit: 2520, angle: 1.2, radius: 56, color: '#9fd8e8', dark: '#5a8a9c',
    value: 35, fuel: 10,
    find: 'Frozen archive — a library sealed under the ice.',
  },
  {
    id: 'durn', name: 'Durn', kind: 'Ringed giant',
    orbit: 3220, angle: 3.3, radius: 78, color: '#8a6fd0', dark: '#4e3a7d',
    value: 50, fuel: 0, ringed: true,
    find: 'The Long Silence — something listened here, once.',
  },
];

// Hidden site: only appears on the map once Ostryn is surveyed.
export const HIDDEN_SITE = {
  id: 'choir', name: 'The Hollow Choir', kind: 'Derelict station',
  orbit: 2900, angle: 5.0, radius: 30, color: '#d8c9a0', dark: '#8a7a52',
  value: 40, fuel: 0,
  find: 'The Hollow Choir — a derelict that still hums.',
};

// The comet, always moving slowly around the system.
export const COMET = {
  id: 'ilyra', name: "Ilyra's Tear", kind: 'Comet',
  orbit: 2100, radius: 20, color: '#bfe8ff', dark: '#6a9ab5',
  value: 30, fuel: 15,
  find: "Ilyra's Tear — water ice, pure enough to drink.",
};

// Asteroid belt between Ostryn and Kethra.
export const BELT = { inner: 1500, outer: 1700, count: 42 };

// Mission brief shown on the title screen.
export const BRIEF = [
  'Survey the Veyr Expanse. Every world you chart is worth survey points;',
  'the far worlds are worth the most. Fuel and the mission clock are finite,',
  'so choose your route. Scan to reveal what is near, land to survey it,',
  'and mind the belt — the rocks do not forgive a careless pilot.',
];

export const CONTROLS = [
  'W / Up — thrust',
  'A D / Left Right — steer',
  'S — brake',
  'SPACE — scan ping',
  'E — survey (hold, in range)',
  'R — refuel at Port Meridian',
  'Click a world — set target',
  'ENTER — launch / continue',
];
