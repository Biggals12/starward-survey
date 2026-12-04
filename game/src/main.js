// main.js — STARWARD's loop, states and self-test.
// One job: own the game object, step it on a fixed clock, and wire
// input, ship, scan, survey and rendering together.

import { VIEW_W, VIEW_H, MISSION_TIME, SHIP } from './config.js';
import { buildWorld, distanceFromHome } from './world.js';
import { Input } from './input.js';
import { Ship } from './ship.js';
import { Scan, Survey, DiscoveryLog } from './scan.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { stateHash } from './random.js';

const STEP = 1 / 60;

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.seed = seed;
    this.world = buildWorld(seed);
    this.input = new Input(canvas);
    this.ship = new Ship(this.world.home.x + 90, this.world.home.y + 40);
    this.scan = new Scan();
    this.survey = new Survey();
    this.log = new DiscoveryLog();
    this.renderer = new Renderer(canvas);
    this.state = 'title'; // title | playing | ended
    this.clock = 0; // seconds since launch, drives twinkle and flame
    this.elapsed = 0; // mission seconds spent
    this.timeLeft = MISSION_TIME;
    this.score = 0;
    this.target = null;
    this.banner = null;
    this.bannerUntil = 0;
    this.camera = { x: this.ship.x, y: this.ship.y };
    this.endTitle = '';
    this.endLine = '';
    this.frozen = false; // screenshot staging: render one fixed frame
    this.nearHome = false;
  }

  get surveyedCount() {
    return this.world.bodies.filter((b) => b.surveyed).length;
  }

  get missionClock() {
    return this.elapsed;
  }

  launch() {
    this.state = 'playing';
    this.elapsed = 0;
    this.timeLeft = MISSION_TIME;
    this.log.add(0, 'MISSION START — survey the Veyr Expanse.');
  }

  // Apply a finished survey: points, fuel, reveals, log and banner.
  applySurvey(body) {
    this.score += body.value;
    if (body.fuel > 0) {
      this.ship.fuel = Math.min(100, this.ship.fuel + body.fuel);
    }
    this.log.add(this.elapsed, `${body.name} surveyed — ${body.find} +${body.value}`);
    let sub = `+${body.value} survey${body.fuel > 0 ? ` · +${body.fuel} fuel` : ''}`;
    if (body.reveals) {
      const hidden = this.world.bodies.find((b) => b.id === body.reveals);
      if (hidden) {
        hidden.revealed = true;
        this.log.add(this.elapsed, `New lead — the chart points to ${hidden.name}.`);
        sub += ` · reveals ${hidden.name.toUpperCase()}`;
      }
    }
    this.banner = { title: `${body.name.toUpperCase()} — ${body.find}`, sub };
    this.bannerUntil = this.clock + 5;
  }

  // One fixed step of play.
  step(dt) {
    this.clock += dt;
    if (this.state === 'title') {
      if (this.input.confirmKey || this.input.consumeClick()) this.launch();
      this.input.consumePressed();
      return;
    }
    if (this.state === 'ended') {
      if (this.input.confirmKey) this.restart();
      this.input.consumePressed();
      return;
    }
    // Playing.
    this.elapsed += dt;
    this.timeLeft = Math.max(0, MISSION_TIME - this.elapsed);

    if (this.input.scanKey) {
      if (this.scan.fire(this.ship)) {
        this.log.add(this.elapsed, 'Scan ping — listening for what is near.');
      }
    }
    this.scan.update(dt);
    if (this.scan.active) {
      const revealed = this.scan.reveal(this.world, this.ship);
      for (const body of revealed) {
        this.log.add(this.elapsed, `Scan found ${body.name} — ${body.kind}, ${body.value} pts.`);
      }
    }

    const hit = this.ship.update(dt, this.input, this.world);
    if (hit === 'hit') {
      this.log.add(this.elapsed, 'Asteroid strike — hull down. Mind the belt.');
    }
    const gained = this.ship.refuel(dt, this.input, this.world.home);
    if (gained > 0) {
      this.nearHome = true;
    } else {
      const dHome = Math.hypot(this.ship.x - this.world.home.x, this.ship.y - this.world.home.y);
      this.nearHome = dHome < this.world.home.radius + 130;
    }

    this.survey.update(dt, this.world, this.ship, this.input, (body) => this.applySurvey(body));

    // Mouse: click a body to target it.
    if (this.input.consumeClick()) {
      const wx = this.input.mouse.clickX - VIEW_W / 2 + this.camera.x;
      const wy = this.input.mouse.clickY - VIEW_H / 2 + this.camera.y;
      let best = null;
      let bestD = Infinity;
      for (const body of this.world.bodies) {
        if (body.hidden && !body.revealed) continue;
        const d = Math.hypot(body.x - wx, body.y - wy);
        if (d < body.radius + 24 && d < bestD) {
          best = body;
          bestD = d;
        }
      }
      if (best) this.target = best;
    }

    // The comet drifts along its orbit.
    const comet = this.world.comet;
    comet.angle += comet.orbitSpeed * dt;
    comet.x = Math.cos(comet.angle) * comet.orbit;
    comet.y = Math.sin(comet.angle) * comet.orbit;
    // Asteroids drift and spin.
    for (const rock of this.world.asteroids) {
      rock.rot += rock.spin * dt;
      rock.x += Math.cos(rock.driftAngle) * rock.drift * dt;
      rock.y += Math.sin(rock.driftAngle) * rock.drift * dt;
    }

    // Camera follows the ship.
    this.camera.x = this.ship.x;
    this.camera.y = this.ship.y;

    if (this.banner && this.clock > this.bannerUntil) this.banner = null;

    // Mission end.
    if (this.timeLeft <= 0) {
      this.end('MISSION COMPLETE', `The clock ran out over the Veyr Expanse.`);
    } else if (this.ship.hull <= 0) {
      this.end('SHIP LOST', 'The hull gave out among the rocks.');
    }
    this.input.consumePressed();
  }

  end(title, line) {
    this.state = 'ended';
    this.endTitle = title;
    this.endLine = line;
    const bonus = Math.round(this.ship.farthest / 100);
    this.score += bonus;
    this.log.add(this.elapsed, `Mission over — farthest ${Math.round(this.ship.farthest)}u (+${bonus} bonus).`);
  }

  restart() {
    const seed = this.seed;
    this.world = buildWorld(seed);
    this.ship = new Ship(this.world.home.x + 90, this.world.home.y + 40);
    this.scan = new Scan();
    this.survey = new Survey();
    this.log = new DiscoveryLog();
    this.state = 'title';
    this.clock = 0;
    this.elapsed = 0;
    this.timeLeft = MISSION_TIME;
    this.score = 0;
    this.target = null;
    this.banner = null;
    this.camera = { x: this.ship.x, y: this.ship.y };
  }

  frame() {
    this.renderer.draw(this);
  }

  // The deterministic self-test: run a scripted mission headlessly and
  // report PASS/FAIL plus a state hash into the page. Two runs with the
  // same seed must print the same hash.
  runSelfTest() {
    const notes = [];
    const fail = (why) => notes.push(`FAIL: ${why}`);
    // Phase 1: thrust toward Cindral for 4 seconds, then scan.
    const startX = this.ship.x;
    const startY = this.ship.y;
    const startFuel = this.ship.fuel;
    this.launch();
    const cindral = this.world.planets[0];
    const aimAt = (body) => {
      this.ship.angle = Math.atan2(body.y - this.ship.y, body.x - this.ship.x);
    };
    for (let tick = 0; tick < 240; tick++) {
      aimAt(cindral);
      this.input.keys.add('w');
      this.step(STEP);
      this.input.keys.delete('w');
    }
    const moved = Math.hypot(this.ship.x - startX, this.ship.y - startY);
    if (moved < 100) fail(`ship barely moved (${moved.toFixed(0)}u after 4s thrust)`);
    if (this.ship.fuel >= startFuel) fail('thrust spent no fuel');
    const scanBefore = this.scan.count;
    this.input.pressed.add(' ');
    this.step(STEP);
    this.input.pressed.delete(' ');
    if (this.scan.count !== scanBefore + 1) fail('scan did not fire');
    // Phase 2: dock beside Cindral and survey it.
    this.ship.x = cindral.x + cindral.radius + 20;
    this.ship.y = cindral.y;
    this.ship.vx = 0;
    this.ship.vy = 0;
    cindral.revealed = true;
    const scoreBefore = this.score;
    for (let tick = 0; tick < 200; tick++) {
      this.input.keys.add('e');
      this.step(STEP);
      this.input.keys.delete('e');
      if (cindral.surveyed) break;
    }
    if (!cindral.surveyed) fail('survey did not complete in range');
    if (this.score !== scoreBefore + cindral.value) fail('survey paid the wrong points');
    // Phase 3: refuel at home.
    this.ship.x = this.world.home.x + 40;
    this.ship.y = this.world.home.y;
    this.ship.fuel = 40;
    for (let tick = 0; tick < 120; tick++) {
      this.input.keys.add('r');
      this.step(STEP);
      this.input.keys.delete('r');
    }
    if (this.ship.fuel <= 40) fail('refuel gave no fuel');
    // Phase 4: run the clock out and check the mission ends.
    this.elapsed = MISSION_TIME - 0.01;
    for (let tick = 0; tick < 10 && this.state !== 'ended'; tick++) this.step(STEP);
    if (this.state !== 'ended') fail('mission did not end when time ran out');

    const snapshot = {
      x: Math.round(this.ship.x),
      y: Math.round(this.ship.y),
      fuel: Math.round(this.ship.fuel * 100) / 100,
      hull: this.ship.hull,
      score: this.score,
      log: this.log.count,
      surveyed: this.surveyedCount,
      state: this.state,
    };
    const hash = stateHash(snapshot);
    const pre = document.getElementById('selftest');
    const verdict = notes.length === 0 ? 'SELFTEST PASS' : 'SELFTEST FAIL';
    const lines = [verdict, `hash=${hash}`, `seed=${this.seed}`, JSON.stringify(snapshot), ...notes];
    if (pre) pre.textContent = lines.join('\n');
    document.title = `${verdict} hash=${hash}`;
    return { pass: notes.length === 0, hash, notes };
  }
}

// Boot: read the query, build the game, and either stage a screenshot,
// run the self-test, or start the live loop.
function boot() {
  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const canvas = document.getElementById('game');
  const game = new Game(canvas, seed);
  const shot = params.get('shot');
  if (shot) {
    stageShot(game, shot);
    game.frame();
    document.title = `STARWARD shot=${shot} seed=${seed}`;
    return game;
  }
  if (params.get('selftest') === '1') {
    const result = game.runSelfTest();
    game.frame();
    return { game, selftest: result };
  }
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!game.frozen) {
      acc += dt;
      while (acc >= STEP) {
        game.step(STEP);
        acc -= STEP;
      }
    }
    game.frame();
    requestAnimationFrame(loop);
  }
  canvas.focus();
  requestAnimationFrame(loop);
  return game;
}

boot();
