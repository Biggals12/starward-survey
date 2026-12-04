// shots.js — deterministic states for the four screenshots.
// One job: pose the game for each shot so the cover sheet shows the
// whole game at a glance: map, transit, discovery, and the full log.
// Every shot freezes the clock and the banner so the capture is stable.

import { MISSION_TIME } from './config.js';

function setShip(g, x, y, angle) {
  g.ship.x = x;
  g.ship.y = y;
  g.ship.vx = 0;
  g.ship.vy = 0;
  g.ship.angle = angle;
  g.ship.trail = [];
}

function logAt(g, clock, text) {
  g.log.add(clock, text);
}

// The ship's camera follows it; keep the camera on the ship, and make
// the farthest-distance readout at least as far as where it sits now.
function snapCamera(g) {
  g.camera.x = g.ship.x;
  g.camera.y = g.ship.y;
  g.ship.farthest = Math.max(g.ship.farthest, Math.hypot(g.ship.x, g.ship.y));
}

export function stageShot(g, name) {
  const w = g.world;
  const byId = (id) => w.bodies.find((b) => b.id === id);
  g.state = 'playing';
  g.frozen = true;
  g.banner = null;
  g.timeLeft = MISSION_TIME;
  g.score = 0;

  if (name === 'start') {
    // Fresh mission: full tanks, home in view, chart open, log started.
    setShip(g, w.home.x + 90, w.home.y + 40, -Math.PI / 2);
    g.ship.fuel = 100;
    g.ship.hull = 100;
    g.timeLeft = 600;
    g.target = byId('veyra');
    g.scan.active = false;
    logAt(g, 0, 'MISSION START — survey the Veyr Expanse.');
    snapCamera(g);
    return;
  }

  if (name === 'transit') {
    // Mid-flight to Kethra: thrust flame, a scan ping mid-bloom,
    // a target line, fuel spent, two finds already logged.
    const kethra = byId('kethra');
    setShip(g, kethra.x + 420, kethra.y - 200, Math.atan2(kethra.y - (kethra.y - 200), kethra.x - (kethra.x + 420)));
    g.ship.vx = -180;
    g.ship.vy = 86;
    g.ship.thrusting = true;
    g.ship.trail = [
      { x: g.ship.x + 90, y: g.ship.y - 38, age: 0.4 },
      { x: g.ship.x + 60, y: g.ship.y - 25, age: 0.25 },
      { x: g.ship.x + 30, y: g.ship.y - 12, age: 0.1 },
    ];
    g.ship.fuel = 61;
    g.ship.hull = 100;
    g.timeLeft = 374;
    g.score = 25;
    g.target = kethra;
    g.scan.active = true;
    g.scan.radius = 420;
    byId('cindral').surveyed = true;
    byId('cindral').scanned = true;
    byId('veyra').surveyed = true;
    byId('veyra').scanned = true;
    logAt(g, 96, 'Cindral surveyed — ember glass dunes. +10');
    logAt(g, 214, 'Veyra surveyed — abyssal signal. +15');
    snapCamera(g);
    return;
  }

  if (name === 'discovery') {
    // Just surveyed Ostryn: the banner lands, the Choir is revealed.
    const ostryn = byId('ostryn');
    setShip(g, ostryn.x + ostryn.radius + 34, ostryn.y + 20, Math.PI);
    g.ship.fuel = 44;
    g.ship.hull = 92;
    g.timeLeft = 268;
    g.score = 45;
    g.target = byId('choir');
    byId('cindral').surveyed = true;
    byId('veyra').surveyed = true;
    byId('ostryn').surveyed = true;
    byId('ostryn').scanned = true;
    byId('choir').revealed = true;
    byId('choir').scanned = true;
    logAt(g, 96, 'Cindral surveyed — ember glass dunes. +10');
    logAt(g, 214, 'Veyra surveyed — abyssal signal. +15');
    logAt(g, 332, 'Ostryn surveyed — First Cartographers. +20');
    g.banner = {
      title: 'OSTRYN — RUINS OF THE FIRST CARTOGRAPHERS',
      sub: '+20 survey · the chart points to THE HOLLOW CHOIR, 2,900u out',
    };
    snapCamera(g);
    return;
  }

  if (name === 'log') {
    // Late mission near Morvain: a full log, low fuel, far from home.
    const morvain = byId('morvain');
    setShip(g, morvain.x - morvain.radius - 60, morvain.y - 40, 0.5);
    g.ship.fuel = 23;
    g.ship.hull = 88;
    g.timeLeft = 107;
    g.score = 145;
    g.target = byId('durn');
    for (const id of ['cindral', 'veyra', 'ostryn', 'kethra']) {
      byId(id).surveyed = true;
      byId(id).scanned = true;
    }
    byId('choir').revealed = true;
    byId('choir').surveyed = true;
    byId('morvain').scanned = true;
    logAt(g, 96, 'Cindral surveyed — ember glass dunes. +10');
    logAt(g, 214, 'Veyra surveyed — abyssal signal. +15');
    logAt(g, 332, 'Ostryn surveyed — First Cartographers. +20');
    logAt(g, 401, 'Kethra surveyed — canopy spores. +25');
    logAt(g, 448, 'The Hollow Choir surveyed — it still hums. +40');
    logAt(g, 471, 'Fuel cache found — comet ice. +15 fuel');
    logAt(g, 493, 'Morvain in range — hold E to survey the archive.');
    snapCamera(g);
    return;
  }

  // Unknown shot name: fall back to the start pose.
  stageShot(g, 'start');
}
