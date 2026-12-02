// Everything the player sees: the desert circuit, the cars, the HUD with its
// lap counter and speed readout, the minimap, and the title and results
// screens. The camera follows the player car; screenshots may pin it.
import { CAR, COLORS, TRACK, VIEW } from './config.js';
import { decor, track } from './track.js';
import { SCREEN_COUNTDOWN, SCREEN_FINISH, SCREEN_RACE, SCREEN_TITLE } from './race.js';

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function trackPath() {
  const path = new Path2D();
  const pts = track.points;
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]);
  path.closePath();
  return path;
}

const PATH = trackPath();

function drawSand(ctx, camera) {
  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(camera.x, camera.y, camera.w, camera.h);
  // Patches of lighter and darker sand, fixed by a hash of their cell.
  const cell = 130;
  const x0 = Math.floor(camera.x / cell) * cell;
  const y0 = Math.floor(camera.y / cell) * cell;
  for (let x = x0; x < camera.x + camera.w + cell; x += cell) {
    for (let y = y0; y < camera.y + camera.h + cell; y += cell) {
      const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      if (h > 0.72) {
        ctx.fillStyle = COLORS.sandLight;
        ctx.fillRect(x + 8, y + 8, cell - 16, cell - 16);
      } else if (h < 0.22) {
        ctx.fillStyle = COLORS.sandDark;
        ctx.fillRect(x + 20, y + 26, cell - 40, cell - 52);
      }
    }
  }
}

function drawDecor(ctx) {
  // Grandstand south of the start straight, with a crowd of dots.
  ctx.save();
  ctx.fillStyle = '#7c5a2e';
  ctx.fillRect(640, 1620, 640, 46);
  ctx.fillStyle = '#a87c3f';
  ctx.fillRect(640, 1620, 640, 12);
  const crowd = ['#e11d48', '#f59e0b', '#38bdf8', '#f5f1e6', '#84cc16'];
  for (let i = 0; i < 180; i++) {
    const x = 652 + ((i * 37) % 616);
    const y = 1636 + Math.floor(i / 22) * 5;
    ctx.fillStyle = crowd[i % crowd.length];
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.restore();
  for (const t of decor.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(t.x + 6, t.y + 8, t.r, t.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c6b2f';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d7a3a';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(t.x - 2, t.y + t.r * 0.5, 4, t.r * 0.5);
  }
  for (const r of decor.rocks) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rot);
    ctx.fillStyle = '#8d8578';
    ctx.beginPath();
    ctx.ellipse(0, 0, r.r, r.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a39a8a';
    ctx.beginPath();
    ctx.ellipse(-r.r * 0.25, -r.r * 0.25, r.r * 0.5, r.r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const s of decor.stacks) {
    ctx.fillStyle = '#1f2126';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33363d';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKerbs(ctx) {
  const n = track.n;
  for (let i = 0; i < n; i++) {
    if (Math.abs(track.curve[i]) < 0.0032) continue;
    if (i % 3 !== 0) continue;
    const side = track.curve[i] > 0 ? 1 : -1;
    const p = track.points[i];
    const h = track.heading[i];
    const x = p[0] - Math.sin(h) * side * (TRACK.halfWidth - 4);
    const y = p[1] + Math.cos(h) * side * (TRACK.halfWidth - 4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(h);
    ctx.fillStyle = Math.floor(i / 3) % 2 === 0 ? COLORS.kerbRed : COLORS.kerbWhite;
    ctx.fillRect(-7, -8, 14, 16);
    ctx.restore();
  }
}

function drawStartLine(ctx) {
  const p = track.points[0];
  const h = track.heading[0];
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(h);
  const cols = 8;
  const rows = 2;
  const w = (TRACK.width - 8) / cols;
  const d = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#f5f1e6';
      ctx.fillRect(-TRACK.halfWidth + 4 + c * w, -d + r * d, w, d);
    }
  }
  ctx.restore();
}

function drawCar(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Wheels.
  ctx.fillStyle = '#14161a';
  for (const [wx, wy] of [[-14, -13], [12, -13], [-14, 13], [12, 13]]) {
    ctx.fillRect(wx - 6, wy - 4, 12, 8);
  }
  // Body: nose wedge, cabin, spoiler.
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.moveTo(CAR.length / 2, 0);
  ctx.lineTo(CAR.length / 2 - 10, -CAR.width / 2);
  ctx.lineTo(-CAR.length / 2 + 8, -CAR.width / 2);
  ctx.lineTo(-CAR.length / 2, -CAR.width / 2 + 5);
  ctx.lineTo(-CAR.length / 2, CAR.width / 2 - 5);
  ctx.lineTo(-CAR.length / 2 + 8, CAR.width / 2);
  ctx.lineTo(CAR.length / 2 - 10, CAR.width / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = car.dark;
  ctx.fillRect(-CAR.length / 2 - 2, -CAR.width / 2 + 1, 5, CAR.width - 2);
  ctx.fillStyle = '#101418';
  roundRect(ctx, -6, -8, 16, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#dbeafe';
  roundRect(ctx, -2, -6, 8, 12, 3);
  ctx.fill();
  // Racing number on the roof.
  if (car.number) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(car.number), -16, 0);
  }
  ctx.restore();
  if (isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y - 44);
    ctx.fillStyle = 'rgba(12,14,18,0.8)';
    roundRect(ctx, -22, -11, 44, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('YOU', 0, 0);
    ctx.restore();
  }
}

function drawWorld(ctx, race, camera) {
  drawSand(ctx, camera);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.asphaltEdge;
  ctx.lineWidth = TRACK.width + 10;
  ctx.stroke(PATH);
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = TRACK.width;
  ctx.stroke(PATH);
  ctx.setLineDash([26, 30]);
  ctx.strokeStyle = 'rgba(232,228,216,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke(PATH);
  ctx.setLineDash([]);
  ctx.restore();
  drawKerbs(ctx);
  drawStartLine(ctx);
  drawDecor(ctx);
  // Skid marks, then sparks, then cars.
  ctx.save();
  ctx.strokeStyle = 'rgba(20,18,16,0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const s of race.skids) {
    ctx.globalAlpha = Math.min(1, s.life);
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }
  ctx.restore();
  for (const s of race.sparks) {
    ctx.fillStyle = `rgba(255, 200, 60, ${Math.max(0, s.life * 2)})`;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
  const order = [...race.cars].sort((a, b) => (a === race.player ? 1 : 0) - (b === race.player ? 1 : 0));
  for (const car of order) drawCar(ctx, car, car === race.player);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
}

function drawMinimap(ctx, race) {
  const w = 230;
  const h = 156;
  const x = VIEW.w - w - 16;
  const y = VIEW.h - h - 16;
  panel(ctx, x, y, w, h);
  const sx = w / 2900;
  const sy = h / 1980;
  const s = Math.min(sx, sy);
  const ox = x + (w - 2800 * s) / 2;
  const oy = y + (h - 1900 * s) / 2 + 8;
  ctx.save();
  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.points.forEach(([px, py], i) => {
    const X = ox + px * s;
    const Y = oy + py * s;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car === race.player ? '#fff' : car.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * s, oy + car.y * s, car === race.player ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car === race.player) {
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, race) {
  const p = race.player;
  const place = race.positionOf(p);
  // Top-left: lap and position.
  panel(ctx, 16, 14, 218, 96);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(race.lapText(p), 32, 50);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = place === 1 ? '#fbbf24' : COLORS.hudText;
  ctx.fillText(`P${place}/4`, 32, 82);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  const gap = race.gapToAhead(p);
  ctx.fillText(place === 1 ? 'LEADER' : `+${gap.toFixed(1)}s ahead`, 96, 82);
  // Top-right: speed and times.
  panel(ctx, VIEW.w - 234, 14, 218, 118);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(race.speedKmh(p)), VIEW.w - 66, 58);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('km/h', VIEW.w - 32, 58);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`TIME ${formatTime(race.time)}`, VIEW.w - 32, 88);
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`BEST ${formatTime(p.bestLap)}`, VIEW.w - 32, 112);
  drawMinimap(ctx, race);
  // Bottom-left: controls reminder.
  ctx.fillStyle = 'rgba(12,14,18,0.6)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows drive · Space handbrake · P pause · M mute', 18, VIEW.h - 18);
  // Corner warning.
  if (race.warnCorner && race.screen === SCREEN_RACE) {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ BRAKE!', VIEW.w / 2, 132);
  }
  // Centre banner.
  if (race.messageTime > 0) {
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(race.message, VIEW.w / 2, 200);
  }
  // Countdown.
  if (race.screen === SCREEN_COUNTDOWN) {
    const text = race.countdownText();
    ctx.fillStyle = text === 'GO!' ? '#84cc16' : COLORS.hudText;
    ctx.font = 'bold 120px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, VIEW.w / 2, VIEW.h / 2 - 40);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawTitle(ctx, race, input) {
  ctx.fillStyle = 'rgba(10, 10, 14, 0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('MAKE.FUN RACING', VIEW.w / 2, 118);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('DUSTLINE', VIEW.w / 2, 208);
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('GRAND PRIX', VIEW.w / 2, 292);
  ctx.fillStyle = '#f5f1e6';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Three laps of the desert dusk circuit. Beat Zola, Maren and Kito to the line.', VIEW.w / 2, 348);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d8d2c2';
  ctx.fillText('Corners reward braking early. Sand is slow. The kerbs are free.', VIEW.w / 2, 380);
  // Start button.
  const bw = 280;
  const bh = 64;
  const bx = VIEW.w / 2 - bw / 2;
  const by = 440;
  const hover =
    input.mouse.x >= bx && input.mouse.x <= bx + bw && input.mouse.y >= by && input.mouse.y <= by + bh;
  ctx.fillStyle = hover ? '#fbbf24' : '#f59e0b';
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('START RACE', VIEW.w / 2, by + bh / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  input.buttons = [{ id: 'start', x: bx, y: by, w: bw, h: bh }];
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Drive: WASD or arrow keys · Handbrake: Space · Pause: P · Mute: M · Click or press Enter', VIEW.w / 2, 560);
  ctx.fillStyle = '#b9b2a0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('An original game: no licensed cars, tracks or music. All art drawn in code, all sound synthesised.', VIEW.w / 2, 596);
}

function drawFinish(ctx, race, input) {
  ctx.fillStyle = 'rgba(10, 10, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const r = race.results;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(r.place === 1 ? '🏆 YOU WIN THE DUSTLINE GRAND PRIX' : 'RACE COMPLETE', VIEW.w / 2, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(`P${r.place}  ·  ${formatTime(r.totalTime)}`, VIEW.w / 2, 168);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#f5f1e6';
  ctx.fillText(`Best lap ${formatTime(r.bestLap)}`, VIEW.w / 2, 204);
  // Results table.
  const tw = 640;
  const tx = VIEW.w / 2 - tw / 2;
  const ty = 240;
  panel(ctx, tx, ty, tw, 44 + r.order.length * 44);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  r.order.forEach((row, i) => {
    const y = ty + 34 + i * 44;
    ctx.fillStyle = row.color;
    ctx.fillRect(tx + 18, y - 13, 16, 16);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(`${i + 1}. ${row.name}`, tx + 46, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(row.time), tx + tw - 170, y);
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`best ${formatTime(row.bestLap)}`, tx + tw - 18, y);
    ctx.textAlign = 'left';
  });
  // Race again button.
  const bw = 280;
  const bh = 60;
  const bx = VIEW.w / 2 - bw / 2;
  const by = 560;
  const hover =
    input.mouse.x >= bx && input.mouse.x <= bx + bw && input.mouse.y >= by && input.mouse.y <= by + bh;
  ctx.fillStyle = hover ? '#fbbf24' : '#f59e0b';
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RACE AGAIN', VIEW.w / 2, by + bh / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  input.buttons = [{ id: 'again', x: bx, y: by, w: bw, h: bh }];
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press R or click RACE AGAIN', VIEW.w / 2, 652);
}

/** The camera: world rectangle shown on screen, centred on the player. */
export function cameraFor(race, shotCamera) {
  if (shotCamera) return shotCamera;
  const p = race.player;
  const zoom = 0.82;
  const lookX = p.x + p.vx * 0.25;
  const lookY = p.y + p.vy * 0.25;
  const w = VIEW.w / zoom;
  const h = VIEW.h / zoom;
  return { x: lookX - w / 2, y: lookY - h / 2, w, h, zoom };
}

export function render(ctx, race, input, shotCamera) {
  const camera = cameraFor(race, shotCamera);
  ctx.save();
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  const zoom = camera.zoom ?? VIEW.w / camera.w;
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, race, camera);
  ctx.restore();
  if (race.screen === SCREEN_TITLE) drawTitle(ctx, race, input);
  else if (race.screen === SCREEN_FINISH) drawFinish(ctx, race, input);
  else drawHud(ctx, race);
  // Speed streaks at the edges when the player is flat out.
  if (race.screen === SCREEN_RACE && Math.abs(race.player.speed) > 520) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 90 + i * 100 + ((race.time * 700 + i * 53) % 100);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(46 + (i % 3) * 22, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
