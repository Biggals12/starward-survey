// ship.js — the survey ship.
// One job: move the ship (thrust, steer, drift, brake), spend fuel,
// take asteroid hits and dock for refuel. No drawing here.

import { SHIP, DAMAGE, REFUEL } from './config.js';

export class Ship {
  constructor(homeX, homeY) {
    this.homeX = homeX;
    this.homeY = homeY;
    this.reset();
  }

  reset() {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2; // nose up, away from the star
    this.fuel = 100;
    this.hull = 100;
    this.thrusting = false;
    this.braking = false;
    this.invulnerable = 0;
    this.farthest = Math.hypot(this.x, this.y);
    this.trail = []; // recent exhaust positions, for the renderer
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get outOfFuel() {
    return this.fuel <= 0;
  }

  // One fixed step. `input` is the Input instance; `world` supplies
  // the asteroids for collision. Returns 'hit' when a rock is struck.
  update(dt, input, world) {
    this.thrusting = false;
    this.braking = false;
    if (this.invulnerable > 0) this.invulnerable -= dt;

    if (input.steerLeft) this.angle -= SHIP.rotate * dt;
    if (input.steerRight) this.angle += SHIP.rotate * dt;

    if (input.thrust && !this.outOfFuel) {
      this.thrusting = true;
      this.vx += Math.cos(this.angle) * SHIP.accel * dt;
      this.vy += Math.sin(this.angle) * SHIP.accel * dt;
      this.fuel = Math.max(0, this.fuel - SHIP.thrustFuel * dt);
    }
    if (input.brake && !this.outOfFuel) {
      this.braking = true;
      const damp = Math.exp(-SHIP.brakeDrag * dt);
      this.vx *= damp;
      this.vy *= damp;
      this.fuel = Math.max(0, this.fuel - SHIP.brakeFuel * dt);
    }

    // Drag keeps the ship near its soft speed cap.
    const drag = Math.exp(-SHIP.drag * dt);
    this.vx *= drag;
    this.vy *= drag;
    const speed = this.speed;
    if (speed > SHIP.maxSpeed) {
      this.vx = (this.vx / speed) * SHIP.maxSpeed;
      this.vy = (this.vy / speed) * SHIP.maxSpeed;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const far = Math.hypot(this.x, this.y);
    if (far > this.farthest) this.farthest = far;

    // Exhaust trail: keep the last half second of positions.
    if (this.thrusting) {
      this.trail.push({ x: this.x, y: this.y, age: 0 });
    }
    for (const p of this.trail) p.age += dt;
    while (this.trail.length > 0 && this.trail[0].age > 0.5) this.trail.shift();

    // Asteroid impacts.
    if (this.invulnerable <= 0) {
      for (const rock of world.asteroids) {
        const dx = this.x - rock.x;
        const dy = this.y - rock.y;
        const hit = rock.radius + SHIP.radius;
        if (dx * dx + dy * dy < hit * hit) {
          this.hull = Math.max(0, this.hull - DAMAGE.asteroidHit);
          this.invulnerable = DAMAGE.invulnerable;
          // Bounce away from the rock.
          const d = Math.hypot(dx, dy) || 1;
          this.vx = (dx / d) * 160;
          this.vy = (dy / d) * 160;
          return 'hit';
        }
      }
    }
    return null;
  }

  // Refuel while docked near home. Returns fuel gained this step.
  refuel(dt, input, home) {
    const dx = this.x - home.x;
    const dy = this.y - home.y;
    const inRange = Math.hypot(dx, dy) < home.radius + REFUEL.dockRange;
    if (!inRange || !input.refuelKey) return 0;
    const before = this.fuel;
    this.fuel = Math.min(100, this.fuel + REFUEL.rate * dt);
    return this.fuel - before;
  }
}
