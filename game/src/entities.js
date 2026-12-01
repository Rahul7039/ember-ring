// EMBER RING — the things that move: embers to catch, rocks to dodge,
// sparks that fly when either is touched, and floating score popups.
import { CONFIG } from './config.js';

let nextId = 1;

// An ember drifts slowly across the ring; catching it feeds the star.
export function makeEmber(angle, radius, drift, value) {
  return {
    id: nextId++,
    kind: 'ember',
    angle,
    radius,
    drift, // radial speed, px per second (negative = inward)
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * 3,
    pulse: Math.random() * Math.PI * 2,
    value: value || CONFIG.emberValue,
    dead: false,
  };
}

// A void rock crosses the ring and must be dodged; grazing it pays.
export function makeRock(angle, radius, radialSpeed, size) {
  const points = [];
  const corners = 7 + Math.floor(Math.random() * 3);
  for (let i = 0; i < corners; i++) {
    const a = (i / corners) * Math.PI * 2;
    const r = size * (0.72 + Math.random() * 0.5);
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return {
    id: nextId++,
    kind: 'rock',
    angle,
    radius,
    radialSpeed, // px per second toward/away from the star (sign = direction)
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * 2.2,
    size,
    points,
    grazed: false,
    dead: false,
  };
}

// A spark: a short-lived glowing mote from a collect or a hit.
export function makeParticle(x, y, vx, vy, life, color, size) {
  return {
    id: nextId++,
    kind: 'particle',
    x,
    y,
    vx,
    vy,
    life,
    maxLife: life,
    color,
    size,
    dead: false,
  };
}

export function burstParticles(x, y, color, count, speed) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    out.push(makeParticle(
      x, y,
      Math.cos(a) * v, Math.sin(a) * v,
      0.45 + Math.random() * 0.35,
      color,
      2 + Math.random() * 3.5,
    ));
  }
  return out;
}

// A floating score label that rises and fades.
export function makePopup(x, y, text, color) {
  return {
    id: nextId++,
    kind: 'popup',
    x,
    y,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
    dead: false,
  };
}

// Polar (angle, radius) to screen space around the star.
export function polarToXY(angle, radius, centerX, centerY) {
  return {
    x: centerX + Math.cos(angle) * radius,
    y: centerY + Math.sin(angle) * radius,
  };
}

export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}
