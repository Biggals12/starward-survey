// render.js — everything STARWARD draws.
// One job: turn the game state into one readable frame: the map, the
// ship, the HUD and the log, all legible when the screenshot is shrunk.

import { VIEW_W, VIEW_H, TAU, MISSION_TIME, BRIEF, CONTROLS, SHIP } from './config.js';

const SANS = '"Segoe UI", Arial, Helvetica, sans-serif';
const MONO = '"Courier New", Courier, monospace';
const INK = '#dfe9f5';
const DIM = '#8aa3bd';
const CYAN = '#6ee7ff';
const AMBER = '#ffb454';
const PANEL = 'rgba(8, 16, 32, 0.82)';
const EDGE = '#2a4a6b';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtNum(n) {
  return Math.round(n).toLocaleString('en-US');
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(g) {
    const ctx = this.ctx;
    const camX = g.camera.x;
    const camY = g.camera.y;
    // Space.
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(1, '#03040a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const toX = (wx) => wx - camX + VIEW_W / 2;
    const toY = (wy) => wy - camY + VIEW_H / 2;

    // Nebulae (screen-space, slow parallax).
    for (const n of g.world.nebulae) {
      const nx = toX(n.x) * 0.2 + VIEW_W * 0.4;
      const ny = toY(n.y) * 0.2 + VIEW_H * 0.4;
      const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r * 0.5);
      grad.addColorStop(0, `rgba(${n.color}, 0.20)`);
      grad.addColorStop(1, `rgba(${n.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(nx - n.r * 0.5, ny - n.r * 0.5, n.r, n.r);
    }
    // Starfield (parallax 0.3).
    for (const s of g.world.starfield) {
      const sx = toX(s.x) * 0.3 + VIEW_W * 0.35;
      const sy = toY(s.y) * 0.3 + VIEW_H * 0.35;
      if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(g.clock * 2 + s.tw);
      ctx.fillStyle = `rgba(220, 232, 255, ${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, s.r, s.r);
    }

    // Orbit rings.
    ctx.strokeStyle = 'rgba(120, 160, 210, 0.14)';
    ctx.lineWidth = 1;
    for (const p of g.world.planets) {
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), p.orbit, 0, TAU);
      ctx.stroke();
    }

    // The star.
    const sx = toX(0);
    const sy = toY(0);
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 260);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
    glow.addColorStop(0.35, 'rgba(255, 170, 60, 0.18)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 260, sy - 260, 520, 520);
    ctx.fillStyle = '#ffd682';
    ctx.beginPath();
    ctx.arc(sx, sy, 90, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(sx, sy, 62, 0, TAU);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('VEYR', sx, sy + 112);

    this.drawBodies(ctx, g, toX, toY);
    this.drawAsteroids(ctx, g, toX, toY);
    this.drawShip(ctx, g, toX, toY);
    this.drawScan(ctx, g, toX, toY);
    if (g.state === 'playing' || g.state === 'ended' || g.shot) this.drawHud(ctx, g);
    if (g.state === 'title') this.drawTitle(ctx, g);
    if (g.state === 'ended') this.drawEnd(ctx, g);
  }

  drawBodies(ctx, g, toX, toY) {
    for (const body of g.world.bodies) {
      if (body.hidden && !body.revealed) continue;
      const x = toX(body.x);
      const y = toY(body.y);
      if (x < -160 || x > VIEW_W + 160 || y < -160 || y > VIEW_H + 160) {
        // Still draw the label arrow for off-screen targets.
        if (g.target === body) this.drawOffscreenMarker(ctx, x, y, body);
        continue;
      }
      // Body disc.
      const grad = ctx.createRadialGradient(x - body.radius * 0.35, y - body.radius * 0.4, body.radius * 0.1, x, y, body.radius);
      grad.addColorStop(0, body.color);
      grad.addColorStop(1, body.dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, body.radius, 0, TAU);
      ctx.fill();
      // Surface marks.
      ctx.fillStyle = body.dark;
      for (const m of body.marks) {
        ctx.beginPath();
        ctx.arc(x + m.x, y + m.y, m.r, 0, TAU);
        ctx.fill();
      }
      // Ring for the ringed giant.
      if (body.ringed) {
        ctx.strokeStyle = 'rgba(220, 200, 255, 0.55)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(x, y, body.radius * 1.7, body.radius * 0.5, -0.35, 0, TAU);
        ctx.stroke();
      }
      // Surveyed check.
      if (body.surveyed) {
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, body.radius + 9, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = CYAN;
        ctx.font = `700 13px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.fillText('✓ SURVEYED', x, y + body.radius + 26);
      }
      // Name label.
      ctx.fillStyle = body.surveyed ? CYAN : INK;
      ctx.font = `700 ${body.radius >= 60 ? 17 : 15}px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(body.name.toUpperCase(), x, y - body.radius - 10);
      if (body.scanned || body.surveyed) {
        ctx.fillStyle = DIM;
        ctx.font = `13px ${SANS}`;
        ctx.fillText(`${body.kind} · ${body.value} pts`, x, y - body.radius - 28);
      }
      // Target ring.
      if (g.target === body) {
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(x, y, body.radius + 16, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Survey progress ring.
      if (g.survey.target === body && g.survey.progress > 0) {
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, body.radius + 16, -Math.PI / 2, -Math.PI / 2 + TAU * g.survey.progress);
        ctx.stroke();
        ctx.fillStyle = CYAN;
        ctx.font = `700 15px ${SANS}`;
        ctx.fillText('SURVEYING…', x, y + body.radius + 44);
      }
    }
    // Home station icon (drawn as a body above, plus docking arms).
    const h = g.world.home;
    const hx = toX(h.x);
    const hy = toY(h.y);
    ctx.strokeStyle = '#e8d27a';
    ctx.lineWidth = 3;
    ctx.strokeRect(hx - 14, hy - 14, 28, 28);
    ctx.beginPath();
    ctx.moveTo(hx - 26, hy);
    ctx.lineTo(hx - 14, hy);
    ctx.moveTo(hx + 14, hy);
    ctx.lineTo(hx + 26, hy);
    ctx.stroke();
  }

  drawOffscreenMarker(ctx, x, y, body) {
    // Point at an off-screen target from inside the clear play area:
    // below the discovery banner, left of the log panel and minimap,
    // above the controls strip — never on top of the HUD. The clamp
    // leaves room for the longest name either side of the centre.
    const cx = Math.max(110, Math.min(900, x));
    const cy = Math.max(160, Math.min(VIEW_H - 48, y));
    ctx.fillStyle = AMBER;
    ctx.font = `700 14px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`▶ ${body.name.toUpperCase()}`, cx, cy);
  }

  drawAsteroids(ctx, g, toX, toY) {
    ctx.fillStyle = '#8a8f98';
    for (const rock of g.world.asteroids) {
      const x = toX(rock.x);
      const y = toY(rock.y);
      if (x < -30 || x > VIEW_W + 30 || y < -30 || y > VIEW_H + 30) continue;
      ctx.beginPath();
      rock.points.forEach((p, i) => {
        const a = p.a + rock.rot;
        const px = x + Math.cos(a) * rock.radius * p.d;
        const py = y + Math.sin(a) * rock.radius * p.d;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
    }
  }

  drawShip(ctx, g, toX, toY) {
    const ship = g.ship;
    const x = toX(ship.x);
    const y = toY(ship.y);
    // Exhaust trail.
    if (ship.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 170, 80, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toX(ship.trail[0].x), toY(ship.trail[0].y));
      for (const p of ship.trail) ctx.lineTo(toX(p.x), toY(p.y));
      ctx.stroke();
    }
    // Target line.
    if (g.target) {
      ctx.strokeStyle = 'rgba(255, 180, 84, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(toX(g.target.x), toY(g.target.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    // Engine flame.
    if (ship.thrusting) {
      const flick = 14 + Math.sin(g.clock * 40) * 5;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a dart the player can read at a glance.
    ctx.fillStyle = ship.invulnerable > 0 && Math.floor(g.clock * 8) % 2 === 0 ? '#ff6b6b' : '#e8eef7';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.arc(4, 0, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawScan(ctx, g, toX, toY) {
    if (!g.scan.active) return;
    const x = toX(g.ship.x);
    const y = toY(g.ship.y);
    ctx.strokeStyle = `rgba(110, 231, 255, ${Math.max(0, 1 - g.scan.radius / 950).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, g.scan.radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, g.scan.radius * 0.66, 0, TAU);
    ctx.stroke();
  }

  drawHud(ctx, g) {
    const ship = g.ship;
    // Top bar.
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, VIEW_W, 66);
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 66.5);
    ctx.lineTo(VIEW_W, 66.5);
    ctx.stroke();
    ctx.textAlign = 'left';
    // Fuel.
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText('FUEL', 16, 24);
    bar(ctx, 70, 10, 240, 20, ship.fuel / 100, ship.fuel < 25 ? '#ff6b6b' : AMBER, '#1c2a3d');
    ctx.fillStyle = ship.fuel < 25 ? '#ff6b6b' : INK;
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(String(Math.round(ship.fuel)), 318, 28);
    // Hull.
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText('HULL', 16, 54);
    bar(ctx, 70, 40, 240, 20, ship.hull / 100, ship.hull < 30 ? '#ff6b6b' : '#7ddc8a', '#1c2a3d');
    ctx.fillStyle = INK;
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(String(Math.round(ship.hull)), 318, 58);
    // Time.
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText('TIME LEFT', 380, 24);
    ctx.font = `700 26px ${MONO}`;
    ctx.fillStyle = g.timeLeft < 60 ? '#ff6b6b' : INK;
    ctx.fillText(`T-${fmtTime(g.timeLeft)}`, 380, 56);
    // Survey score.
    ctx.fillStyle = INK;
    ctx.font = `700 15px ${SANS}`;
    ctx.fillText('SURVEY', 540, 24);
    ctx.font = `700 26px ${MONO}`;
    ctx.fillStyle = CYAN;
    ctx.fillText(fmtNum(g.score), 540, 56);
    // Distance from home.
    ctx.fillStyle = DIM;
    ctx.font = `15px ${SANS}`;
    ctx.fillText(`FARTHEST ${fmtNum(ship.farthest)}u`, 700, 24);
    ctx.fillText(`DIST ${fmtNum(Math.hypot(ship.x, ship.y))}u`, 700, 54);
    // Target readout.
    if (g.target) {
      const d = Math.hypot(g.target.x - ship.x, g.target.y - ship.y);
      const eta = ship.speed > 20 ? Math.round(d / ship.speed) : null;
      const fuelNeed = Math.round((d / 430) * 5.5);
      ctx.fillStyle = AMBER;
      ctx.font = `700 17px ${SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText(`TARGET: ${g.target.name.toUpperCase()} · ${fmtNum(d)}u${eta !== null ? ` · ETA ${eta}s` : ''} · FUEL ~${fuelNeed}`, VIEW_W - 16, 28);
      ctx.fillStyle = DIM;
      ctx.font = `15px ${SANS}`;
      ctx.fillText(`${g.target.kind} · ${g.target.value} pts${g.target.surveyed ? ' · SURVEYED' : ''}`, VIEW_W - 16, 54);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = DIM;
      ctx.font = `15px ${SANS}`;
      ctx.textAlign = 'right';
      ctx.fillText('No target — click a world to set one', VIEW_W - 16, 40);
      ctx.textAlign = 'left';
    }

    // Discovery log panel.
    const px = 1006;
    const py = 78;
    const pw = 258;
    const ph = 330;
    ctx.fillStyle = PANEL;
    rr(ctx, px, py, pw, ph, 8);
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.font = `700 16px ${SANS}`;
    ctx.fillText('DISCOVERY LOG', px + 12, py + 24);
    ctx.fillStyle = DIM;
    ctx.font = `13px ${SANS}`;
    ctx.fillText(`${g.log.count} found · ${g.surveyedCount}/8 worlds`, px + 12, py + 44);
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 52);
    ctx.lineTo(px + pw - 12, py + 52);
    ctx.stroke();
    const entries = g.log.tail(7);
    let ey = py + 74;
    ctx.font = `13px ${SANS}`;
    for (const e of entries) {
      ctx.fillStyle = CYAN;
      ctx.fillText(e.time, px + 12, ey);
      ctx.fillStyle = INK;
      const words = e.text.split(' ');
      let line = '';
      let ly = ey;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > pw - 72 && line) {
          ctx.fillText(line, px + 62, ly);
          ly += 17;
          line = w;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, px + 62, ly);
      ey = ly + 22;
    }
    if (entries.length === 0) {
      ctx.fillStyle = DIM;
      ctx.fillText('Nothing yet. Scan, then land.', px + 12, ey);
    }

    // Controls hint.
    ctx.fillStyle = 'rgba(8, 16, 32, 0.75)';
    ctx.fillRect(12, VIEW_H - 30, 640, 22);
    ctx.fillStyle = DIM;
    ctx.font = `13px ${SANS}`;
    ctx.fillText('W thrust · A/D steer · S brake · SPACE scan · E survey (hold) · R refuel · click world = target', 20, VIEW_H - 14);

    // Minimap.
    this.drawMinimap(ctx, g);

    // Discovery banner.
    if (g.banner) {
      const bw = 560;
      const bx = (VIEW_W - bw) / 2;
      const by = 78;
      ctx.fillStyle = 'rgba(8, 24, 40, 0.92)';
      rr(ctx, bx, by, bw, 64, 8);
      ctx.fill();
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 2;
      rr(ctx, bx, by, bw, 64, 8);
      ctx.stroke();
      ctx.fillStyle = CYAN;
      ctx.font = `700 17px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(`DISCOVERED: ${g.banner.title}`, VIEW_W / 2, by + 26);
      ctx.fillStyle = INK;
      ctx.font = `15px ${SANS}`;
      ctx.fillText(g.banner.sub, VIEW_W / 2, by + 50);
      ctx.textAlign = 'left';
    }

    // Survey prompt when in range.
    if (g.survey.target && g.survey.progress === 0 && g.state === 'playing') {
      ctx.fillStyle = CYAN;
      ctx.font = `700 16px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(`Hold E to survey ${g.survey.target.name.toUpperCase()} — ${g.survey.target.value} pts`, VIEW_W / 2, VIEW_H - 44);
      ctx.textAlign = 'left';
    }
    // Refuel prompt.
    if (g.nearHome && g.state === 'playing') {
      ctx.fillStyle = '#e8d27a';
      ctx.font = `700 16px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('Hold R to refuel at Port Meridian', VIEW_W / 2, VIEW_H - 66);
      ctx.textAlign = 'left';
    }
  }

  drawMinimap(ctx, g) {
    const mx = VIEW_W - 216;
    const my = VIEW_H - 216;
    const ms = 200;
    const scale = ms / 7000;
    const cx = mx + ms / 2;
    const cy = my + ms / 2;
    ctx.fillStyle = PANEL;
    rr(ctx, mx, my, ms, ms, 8);
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText('STAR CHART', mx + 10, my + 18);
    const px = (wx) => cx + wx * scale;
    const py = (wy) => cy + wy * scale;
    ctx.fillStyle = '#ffd682';
    ctx.beginPath();
    ctx.arc(px(0), py(0), 4, 0, TAU);
    ctx.fill();
    for (const body of g.world.bodies) {
      if (body.hidden && !body.revealed) continue;
      ctx.fillStyle = body.surveyed ? CYAN : body.color;
      ctx.beginPath();
      ctx.arc(px(body.x), py(body.y), body.surveyed ? 4 : 3, 0, TAU);
      ctx.fill();
    }
    if (g.target) {
      ctx.strokeStyle = AMBER;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(g.target.x), py(g.target.y), 7, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px(g.ship.x), py(g.ship.y), 3.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px(g.ship.x), py(g.ship.y), 6, 0, TAU);
    ctx.stroke();
  }

  drawTitle(ctx, g) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.86)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = CYAN;
    ctx.font = `700 64px ${SANS}`;
    ctx.fillText('STARWARD', VIEW_W / 2, 150);
    ctx.fillStyle = INK;
    ctx.font = `26px ${SANS}`;
    ctx.fillText('Survey of the Veyr Expanse', VIEW_W / 2, 192);
    ctx.fillStyle = DIM;
    ctx.font = `16px ${SANS}`;
    let y = 240;
    for (const line of BRIEF) {
      ctx.fillText(line, VIEW_W / 2, y);
      y += 24;
    }
    y += 18;
    ctx.fillStyle = INK;
    ctx.font = `700 17px ${SANS}`;
    ctx.fillText('Six worlds. One derelict. One comet. Ten minutes of fuel and time.', VIEW_W / 2, y);
    y += 44;
    ctx.fillStyle = AMBER;
    ctx.font = `700 22px ${SANS}`;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, y);
    y += 52;
    ctx.fillStyle = DIM;
    ctx.font = `15px ${SANS}`;
    for (const c of CONTROLS) {
      ctx.fillText(c, VIEW_W / 2, y);
      y += 22;
    }
    ctx.textAlign = 'left';
  }

  drawEnd(ctx, g) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = CYAN;
    ctx.font = `700 48px ${SANS}`;
    ctx.fillText(g.endTitle, VIEW_W / 2, 130);
    ctx.fillStyle = INK;
    ctx.font = `24px ${SANS}`;
    ctx.fillText(g.endLine, VIEW_W / 2, 172);
    const rows = [
      ['SURVEY SCORE', fmtNum(g.score)],
      ['WORLDS SURVEYED', `${g.surveyedCount} / 8`],
      ['FARTHEST FROM HOME', `${fmtNum(g.ship.farthest)}u`],
      ['FUEL LEFT', `${Math.round(g.ship.fuel)}`],
      ['HULL LEFT', `${Math.round(g.ship.hull)}`],
    ];
    let y = 240;
    ctx.font = `700 20px ${MONO}`;
    for (const [label, value] of rows) {
      ctx.fillStyle = DIM;
      ctx.textAlign = 'right';
      ctx.fillText(label, VIEW_W / 2 - 20, y);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(value, VIEW_W / 2 + 20, y);
      y += 38;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = DIM;
    ctx.font = `15px ${SANS}`;
    ctx.fillText('Press ENTER to fly again', VIEW_W / 2, y + 30);
    ctx.textAlign = 'left';
  }
}

// Re-exported for the self-test's deterministic frame check.
export { fmtTime, fmtNum };
