// world.js — the Veyr system itself.
// One job: build every place in the game from a seed and keep the
// list of bodies, sites and rocks the ship can meet.

import { TAU, STAR, HOME, PLANETS, HIDDEN_SITE, COMET, BELT } from './config.js';
import { mulberry32, hashString, range } from './random.js';

// A body is a place the ship can target and survey: a planet, a site,
// the comet, or the home station.
function makeBody(def, rng) {
  const x = Math.cos(def.angle) * def.orbit;
  const y = Math.sin(def.angle) * def.orbit;
  const detail = mulberry32(hashString(def.id));
  // Surface marks: a few darker patches placed by the body's own seed.
  const marks = [];
  const nMarks = def.radius > 55 ? 7 : 5;
  for (let i = 0; i < nMarks; i++) {
    const a = detail() * TAU;
    const d = detail() * def.radius * 0.55;
    marks.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: range(detail, def.radius * 0.12, def.radius * 0.3),
    });
  }
  return {
    id: def.id,
    name: def.name,
    kind: def.kind,
    x, y,
    radius: def.radius,
    color: def.color,
    dark: def.dark,
    orbit: def.orbit,
    angle: def.angle,
    value: def.value,
    fuel: def.fuel,
    find: def.find,
    reveals: def.reveals || null,
    ringed: !!def.ringed,
    hidden: !!def.hidden,
    revealed: !def.hidden,
    surveyed: false,
    marks,
  };
}

function makeAsteroid(rng) {
  const angle = rng() * TAU;
  const dist = range(rng, BELT.inner, BELT.outer);
  const points = [];
  const n = 7 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    points.push({ a, d: range(rng, 0.7, 1.15) });
  }
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    radius: range(rng, 6, 18),
    spin: range(rng, -0.4, 0.4),
    drift: range(rng, 2, 7),
    driftAngle: angle + Math.PI / 2,
    rot: rng() * TAU,
    points,
  };
}

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const starfield = [];
  for (let i = 0; i < 600; i++) {
    starfield.push({
      x: range(rng, -4200, 4200),
      y: range(rng, -4200, 4200),
      r: range(rng, 0.6, 2.1),
      tw: range(rng, 0, TAU),
    });
  }
  // Three soft nebula blobs, fixed in hue, placed by the seed.
  const nebulae = [
    { x: -2600, y: -1800, r: 1500, color: '38, 80, 140' },
    { x: 2400, y: 1500, r: 1300, color: '110, 50, 120' },
    { x: 600, y: -2800, r: 1100, color: '20, 90, 90' },
  ].map((n) => ({ ...n, x: n.x + range(rng, -300, 300), y: n.y + range(rng, -300, 300) }));

  const planets = PLANETS.map((p) => makeBody(p, rng));
  const home = makeBody({ id: 'home', ...HOME, orbit: HOME.orbit, angle: HOME.angle, radius: HOME.radius, color: '#e8d27a', dark: '#8a7432', value: 0, fuel: 0, kind: 'Home station', find: '' }, rng);
  const choir = makeBody({ ...HIDDEN_SITE, hidden: true }, rng);
  const comet = makeBody({ ...COMET, angle: 2.9, orbit: COMET.orbit }, rng);
  comet.orbitSpeed = 0.012; // radians per second, slow and steady

  const asteroids = [];
  for (let i = 0; i < BELT.count; i++) asteroids.push(makeAsteroid(rng));

  return {
    seed,
    star: STAR,
    starfield,
    nebulae,
    planets,
    home,
    choir,
    comet,
    asteroids,
    // Every surveyable body in one list, home included (home gives no points).
    get bodies() {
      return [this.home, ...this.planets, this.choir, this.comet];
    },
  };
}

// Distance from a point to the star; used for the farthest-distance bonus.
export function distanceFromHome(x, y) {
  return Math.hypot(x, y);
}
