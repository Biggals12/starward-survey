// scan.js — scan pings, surveys and the discovery log.
// One job: turn "what is near the ship" into answers the player can
// act on, and keep the mission's written record.

import { SCAN, SURVEY } from './config.js';

// A ping that grows from the ship and fades; the renderer draws it.
export class Scan {
  constructor() {
    this.radius = 0;
    this.active = false;
    this.cooldown = 0;
    this.count = 0;
  }

  get ready() {
    return this.cooldown <= 0 && !this.active;
  }

  // Fire a ping. Returns true when one actually went out.
  fire(ship) {
    if (!this.ready || ship.outOfFuel) return false;
    this.active = true;
    this.radius = 0;
    this.cooldown = SCAN.cooldown;
    this.count++;
    ship.fuel = Math.max(0, ship.fuel - 1);
    return true;
  }

  update(dt) {
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.active) {
      this.radius += SCAN.expandSpeed * dt;
      if (this.radius >= SCAN.maxRadius) this.active = false;
    }
  }

  // Bodies the current ping has reached and revealed.
  reveal(world, ship) {
    const found = [];
    for (const body of world.bodies) {
      if (body.hidden || body.revealed) continue;
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      if (d <= this.radius) {
        body.revealed = true;
        found.push(body);
      }
    }
    // Planets are always on the chart; a ping marks them "scanned" too.
    for (const body of world.bodies) {
      if (body.hidden || body.surveyed) continue;
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      if (d <= this.radius) body.scanned = true;
    }
    return found;
  }
}

// The mission's written record, newest last, capped for the panel.
export class DiscoveryLog {
  constructor() {
    this.entries = [];
  }

  add(clock, text) {
    const mm = String(Math.floor(clock / 60)).padStart(2, '0');
    const ss = String(Math.floor(clock % 60)).padStart(2, '0');
    this.entries.push({ time: `T+${mm}:${ss}`, text });
    if (this.entries.length > 40) this.entries.shift();
  }

  get count() {
    return this.entries.length;
  }

  // The last few entries, for the side panel.
  tail(n) {
    return this.entries.slice(-n);
  }
}

// Survey progress on one body: hold E in range and the discovery lands.
// Returns the finished body, or null while the survey is still running.
export class Survey {
  constructor() {
    this.target = null;
    this.progress = 0;
  }

  // The nearest surveyable body in range of the ship, if any.
  nearestInRange(world, ship) {
    let best = null;
    let bestD = Infinity;
    for (const body of world.bodies) {
      if (body.hidden || !body.revealed || body.surveyed) continue;
      if (body.value <= 0) continue; // home station is not a discovery
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      const reach = body.radius + SURVEY.rangePad;
      if (d < reach && d < bestD) {
        best = body;
        bestD = d;
      }
    }
    return best;
  }

  update(dt, world, ship, input, onSurveyed) {
    const near = this.nearestInRange(world, ship);
    if (!near || !input.surveyKey) {
      this.target = near;
      this.progress = 0;
      return null;
    }
    this.target = near;
    this.progress += dt / SURVEY.holdTime;
    if (this.progress >= 1) {
      this.progress = 0;
      this.target = null;
      near.surveyed = true;
      onSurveyed(near);
      return near;
    }
    return null;
  }
}
