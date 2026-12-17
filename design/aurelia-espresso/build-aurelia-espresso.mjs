/**
 * AURELIA espresso machine - studio product photograph renderer.
 *
 * Renders a deterministic (seeded) SVG scene to a 2400x1600 PNG/JPG using
 * headless Chrome for rasterisation and sharp for the final grade.
 *
 * Usage:  node design/aurelia-espresso/build-aurelia-espresso.mjs
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'public', 'images');

const W = 2400;
const H = 1600;

/* ------------------------------------------------------------------ */
/* deterministic randomness                                            */
/* ------------------------------------------------------------------ */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261216);
const rr = (min, max) => min + (max - min) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

/* ------------------------------------------------------------------ */
/* small geometry helpers                                              */
/* ------------------------------------------------------------------ */
const n = (v) => Number(v.toFixed(2));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const poly = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])},${n(p[1])}`).join(' ') + ' Z';

/* rounded polygon (quad) path */
function roundedQuad(pts, r) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const cur = pts[i];
    const next = pts[(i + 1) % pts.length];
    const v1 = [prev[0] - cur[0], prev[1] - cur[1]];
    const v2 = [next[0] - cur[0], next[1] - cur[1]];
    const l1 = Math.hypot(v1[0], v1[1]);
    const l2 = Math.hypot(v2[0], v2[1]);
    const a = [cur[0] + (v1[0] / l1) * r, cur[1] + (v1[1] / l1) * r];
    const b = [cur[0] + (v2[0] / l2) * r, cur[1] + (v2[1] / l2) * r];
    out.push(`${i ? 'L' : 'M'}${n(a[0])},${n(a[1])} Q${n(cur[0])},${n(cur[1])} ${n(b[0])},${n(b[1])}`);
  }
  return out.join(' ') + ' Z';
}

/* ------------------------------------------------------------------ */
/* scene geometry                                                      */
/* ------------------------------------------------------------------ */
const WALL_Y = 884; // wall / countertop junction

/* machine front face (slight 3/4 view from the right, camera above top) */
const FL = [840, 452]; // front top left
const FR = [1620, 430]; // front top right
const BR = [1620, 1290]; // front bottom right
const BL = [840, 1258]; // front bottom left

/* back of the machine (recedes toward horizon at y ~ 300, right of frame) */
const BTR = [1742, 372]; // back top right
const BBR = [1742, 1130]; // back bottom right
const BTL = [948, 396]; // back top left

/* bilinear mapping over the front face: u (0..1 left->right), v (0..1 top->bottom) */
function P(u, v) {
  const t = lerp(FL, FR, u);
  const b = lerp(BL, BR, u);
  return lerp(t, b, v);
}

function defs() {
  const plate = roundedQuad([P(0.055, 0.225), P(0.945, 0.225), P(0.945, 0.475), P(0.055, 0.475)], 10);
  const front = roundedQuad([FL, FR, BR, BL], 16);
  const dripGrate = roundedQuad(
    [P(0.075, 0.889), P(0.925, 0.889), P(0.925, 0.957), P(0.075, 0.957)],
    8,
  );
  const pL = P(0.055, 0.35);
  const pR = P(0.945, 0.35);

  return `
  <defs>
    <!-- ============ blur / depth of field ============ -->
    <filter id="blurWall" x="-5%" y="-10%" width="110%" height="120%">
      <feGaussianBlur stdDeviation="4.6"/>
    </filter>
    <filter id="blurSun" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="3.4"/>
    </filter>
    <filter id="blurBeam" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="11"/>
    </filter>
    <filter id="blurCounter" x="-2%" y="-2%" width="104%" height="104%">
      <feGaussianBlur stdDeviation="0.75"/>
    </filter>
    <filter id="blurFg" x="-5%" y="-20%" width="110%" height="140%">
      <feGaussianBlur stdDeviation="9"/>
    </filter>
    <filter id="blurS1" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="blurS2" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="11"/></filter>
    <filter id="blurS3" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="26"/></filter>
    <filter id="blurWallShadow" x="-20%" y="-30%" width="140%" height="160%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="blur1" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>
    <filter id="blur2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <filter id="blur4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4.5"/></filter>

    <!-- ============ textures ============ -->
    <filter id="plasterFine" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="g"/>
      <feComponentTransfer in="g">
        <feFuncR type="linear" slope="1.6" intercept="-0.3"/>
        <feFuncG type="linear" slope="1.6" intercept="-0.3"/>
        <feFuncB type="linear" slope="1.6" intercept="-0.3"/>
      </feComponentTransfer>
    </filter>
    <filter id="plasterBlotch" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.0045 0.009" numOctaves="4" seed="23" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="g"/>
      <feComponentTransfer in="g">
        <feFuncR type="linear" slope="1.0" intercept="-0.02"/>
        <feFuncG type="linear" slope="1.0" intercept="-0.02"/>
        <feFuncB type="linear" slope="1.0" intercept="-0.02"/>
      </feComponentTransfer>
      <feGaussianBlur stdDeviation="2.6"/>
    </filter>
    <filter id="plasterTrowel" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.0015 0.02" numOctaves="3" seed="41" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="g"/>
      <feComponentTransfer in="g">
        <feFuncR type="linear" slope="1.0" intercept="0"/>
        <feFuncG type="linear" slope="1.0" intercept="0"/>
        <feFuncB type="linear" slope="1.0" intercept="0"/>
      </feComponentTransfer>
      <feGaussianBlur stdDeviation="2"/>
    </filter>
    <filter id="anodize" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="g"/>
      <feComponentTransfer in="g">
        <feFuncR type="linear" slope="1.5" intercept="-0.25"/>
        <feFuncG type="linear" slope="1.5" intercept="-0.25"/>
        <feFuncB type="linear" slope="1.5" intercept="-0.25"/>
      </feComponentTransfer>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="5" result="n"/>
      <feColorMatrix in="n" type="matrix"
        values="0.55 0.55 0.55 0 0  0.55 0.55 0.55 0 0  0.55 0.55 0.55 0 0  0 0 0 0 1"/>
    </filter>

    <!-- ============ wall gradients ============ -->
    <linearGradient id="wallBase" x1="0" y1="0" x2="1" y2="0.35">
      <stop offset="0" stop-color="#f0dab6"/>
      <stop offset="0.28" stop-color="#e3caa3"/>
      <stop offset="0.6" stop-color="#cfb48c"/>
      <stop offset="0.85" stop-color="#b99c78"/>
      <stop offset="1" stop-color="#a38766"/>
    </linearGradient>
    <linearGradient id="wallVertical" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff1d6" stop-opacity="0.16"/>
      <stop offset="0.5" stop-color="#fff3dd" stop-opacity="0"/>
      <stop offset="1" stop-color="#5d4630" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="sunPatch" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stop-color="#fffaf0" stop-opacity="0.92"/>
      <stop offset="0.55" stop-color="#fff2dc" stop-opacity="0.72"/>
      <stop offset="1" stop-color="#ffe9c9" stop-opacity="0.36"/>
    </linearGradient>

    <!-- ============ counter ============ -->
    <linearGradient id="counterBase" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a2886a"/>
      <stop offset="0.1" stop-color="#b89e7d"/>
      <stop offset="0.42" stop-color="#ccb493"/>
      <stop offset="0.76" stop-color="#dbc5a4"/>
      <stop offset="1" stop-color="#e5d2b4"/>
    </linearGradient>
    <radialGradient id="counterLightPool" gradientUnits="userSpaceOnUse" cx="620" cy="1210" r="1250">
      <stop offset="0" stop-color="#fff4de" stop-opacity="0.50"/>
      <stop offset="0.4" stop-color="#ffedcf" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#ffe9c8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="junctionShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3f2d18" stop-opacity="0.4"/>
      <stop offset="0.45" stop-color="#3f2d18" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#3f2d18" stop-opacity="0"/>
    </linearGradient>

    <!-- ============ machine gradients ============ -->
    <linearGradient id="frontBody" gradientUnits="userSpaceOnUse" x1="${P(0, 0.45)[0]}" y1="${P(0, 0.45)[1]}" x2="${P(1, 0.45)[0]}" y2="${P(1, 0.45)[1]}">
      <stop offset="0" stop-color="#404349"/>
      <stop offset="0.1" stop-color="#2a2c31"/>
      <stop offset="0.4" stop-color="#191a1e"/>
      <stop offset="0.72" stop-color="#0f1012"/>
      <stop offset="1" stop-color="#070809"/>
    </linearGradient>
    <linearGradient id="softbox" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0" stop-color="#e9f0f8" stop-opacity="0"/>
      <stop offset="0.28" stop-color="#e9f0f8" stop-opacity="0.04"/>
      <stop offset="0.5" stop-color="#f4f7fb" stop-opacity="0.085"/>
      <stop offset="0.72" stop-color="#dfe7f0" stop-opacity="0.04"/>
      <stop offset="1" stop-color="#dfe7f0" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="frontBottomShade" gradientUnits="userSpaceOnUse" x1="0" y1="${P(0.5, 0.78)[1]}" x2="0" y2="${BR[1]}">
      <stop offset="0" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.42"/>
    </linearGradient>
    <linearGradient id="frontBounce" gradientUnits="userSpaceOnUse" x1="0" y1="${P(0.5, 0.86)[1]}" x2="0" y2="${BR[1]}">
      <stop offset="0" stop-color="#e2c193" stop-opacity="0"/>
      <stop offset="1" stop-color="#e2c193" stop-opacity="0.16"/>
    </linearGradient>
    <linearGradient id="frontSheen" gradientUnits="userSpaceOnUse" x1="${P(0, 0.45)[0]}" y1="${P(0, 0.45)[1]}" x2="${P(0.6, 0.45)[0]}" y2="${P(0.6, 0.45)[1]}">
      <stop offset="0" stop-color="#dfe7f0" stop-opacity="0.2"/>
      <stop offset="0.26" stop-color="#c6d0dc" stop-opacity="0.06"/>
      <stop offset="1" stop-color="#b8c4d2" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="topFace" gradientUnits="userSpaceOnUse" x1="${FL[0]}" y1="${FL[1]}" x2="${BTR[0]}" y2="${BTR[1]}">
      <stop offset="0" stop-color="#777a7e"/>
      <stop offset="0.35" stop-color="#4a4d53"/>
      <stop offset="1" stop-color="#25272c"/>
    </linearGradient>
    <linearGradient id="topSheen" gradientUnits="userSpaceOnUse" x1="${FL[0]}" y1="${FL[1]}" x2="${BTR[0]}" y2="${BTR[1]}">
      <stop offset="0" stop-color="#fff1d8" stop-opacity="0.42"/>
      <stop offset="0.5" stop-color="#f4ead8" stop-opacity="0.1"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="topRecess" gradientUnits="userSpaceOnUse" x1="${FL[0]}" y1="${FL[1]}" x2="${BTR[0]}" y2="${BTR[1]}">
      <stop offset="0" stop-color="#3a3d42"/>
      <stop offset="1" stop-color="#191b1f"/>
    </linearGradient>
    <linearGradient id="sideFace" x1="0" y1="0" x2="0.22" y2="1">
      <stop offset="0" stop-color="#121317"/>
      <stop offset="0.55" stop-color="#08090a"/>
      <stop offset="0.88" stop-color="#0e0d0b"/>
      <stop offset="1" stop-color="#3d3022"/>
    </linearGradient>
    <linearGradient id="leftEdgeLight" gradientUnits="userSpaceOnUse" x1="${FL[0]}" y1="${FL[1]}" x2="${BL[0]}" y2="${BL[1]}">
      <stop offset="0" stop-color="#f4f7fb" stop-opacity="0.92"/>
      <stop offset="0.35" stop-color="#c3ccd6" stop-opacity="0.5"/>
      <stop offset="0.8" stop-color="#7d8894" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#6b7480" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="plateSteel" gradientUnits="userSpaceOnUse" x1="${pL[0]}" y1="${pL[1]}" x2="${pR[0]}" y2="${pR[1]}">
      <stop offset="0" stop-color="#f6f3ec"/>
      <stop offset="0.14" stop-color="#dfdcd5"/>
      <stop offset="0.3" stop-color="#bcbab3"/>
      <stop offset="0.46" stop-color="#e8e5de"/>
      <stop offset="0.62" stop-color="#b4b2ac"/>
      <stop offset="0.8" stop-color="#8e8c86"/>
      <stop offset="0.93" stop-color="#aaa8a2"/>
      <stop offset="1" stop-color="#7c7a74"/>
    </linearGradient>
    <linearGradient id="plateShade" gradientUnits="userSpaceOnUse" x1="${pL[0]}" y1="${pL[1]}" x2="${pL[0]}" y2="${P(0.055, 0.475)[1]}">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="0.3" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.82" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.20"/>
    </linearGradient>

    <!-- ============ group head / chrome ============ -->
    <linearGradient id="neckSteel" gradientUnits="userSpaceOnUse" x1="${P(0.241, 0.52)[0]}" y1="${P(0.241, 0.52)[1]}" x2="${P(0.399, 0.52)[0]}" y2="${P(0.399, 0.52)[1]}">
      <stop offset="0" stop-color="#0b0c0f"/>
      <stop offset="0.2" stop-color="#26292e"/>
      <stop offset="0.3" stop-color="#565c64"/>
      <stop offset="0.42" stop-color="#2b2e33"/>
      <stop offset="0.7" stop-color="#15171a"/>
      <stop offset="1" stop-color="#0b0c0e"/>
    </linearGradient>
    <linearGradient id="groupSteel" gradientUnits="userSpaceOnUse" x1="${P(0.2, 0.66)[0]}" y1="${P(0.2, 0.66)[1]}" x2="${P(0.44, 0.66)[0]}" y2="${P(0.44, 0.66)[1]}">
      <stop offset="0" stop-color="#1c1f23"/>
      <stop offset="0.08" stop-color="#565c65"/>
      <stop offset="0.18" stop-color="#b6bdc6"/>
      <stop offset="0.26" stop-color="#f0f3f6"/>
      <stop offset="0.36" stop-color="#8a919b"/>
      <stop offset="0.56" stop-color="#3a3f47"/>
      <stop offset="0.78" stop-color="#191c20"/>
      <stop offset="0.92" stop-color="#35302a"/>
      <stop offset="1" stop-color="#63533f"/>
    </linearGradient>
    <linearGradient id="chromeRing" gradientUnits="userSpaceOnUse" x1="${P(0.19, 0.78)[0]}" y1="${P(0.19, 0.78)[1]}" x2="${P(0.45, 0.78)[0]}" y2="${P(0.45, 0.78)[1]}">
      <stop offset="0" stop-color="#4f5257"/>
      <stop offset="0.18" stop-color="#d9dcdf"/>
      <stop offset="0.3" stop-color="#f6f7f8"/>
      <stop offset="0.45" stop-color="#8b8f95"/>
      <stop offset="0.68" stop-color="#3a3d42"/>
      <stop offset="0.85" stop-color="#6f6a60"/>
      <stop offset="1" stop-color="#2c2b28"/>
    </linearGradient>
    <linearGradient id="basketSteel" gradientUnits="userSpaceOnUse" x1="${P(0.22, 0.81)[0]}" y1="${P(0.22, 0.81)[1]}" x2="${P(0.42, 0.81)[0]}" y2="${P(0.42, 0.81)[1]}">
      <stop offset="0" stop-color="#1b1d20"/>
      <stop offset="0.25" stop-color="#5c6168"/>
      <stop offset="0.42" stop-color="#8d939b"/>
      <stop offset="0.7" stop-color="#22252a"/>
      <stop offset="1" stop-color="#0d0e10"/>
    </linearGradient>
    <linearGradient id="wandSteel" gradientUnits="userSpaceOnUse" x1="1648" y1="700" x2="1772" y2="700">
      <stop offset="0" stop-color="#33373d"/>
      <stop offset="0.28" stop-color="#b4bac2"/>
      <stop offset="0.44" stop-color="#eef1f4"/>
      <stop offset="0.6" stop-color="#666c74"/>
      <stop offset="0.84" stop-color="#22252a"/>
      <stop offset="1" stop-color="#4a443a"/>
    </linearGradient>
    <linearGradient id="traySteel" gradientUnits="userSpaceOnUse" x1="${P(0.075, 0.92)[0]}" y1="${P(0.075, 0.92)[1]}" x2="${P(0.925, 0.92)[0]}" y2="${P(0.925, 0.92)[1]}">
      <stop offset="0" stop-color="#7a7d82"/>
      <stop offset="0.16" stop-color="#54585d"/>
      <stop offset="0.34" stop-color="#64686d"/>
      <stop offset="0.55" stop-color="#3e4145"/>
      <stop offset="0.78" stop-color="#2e3135"/>
      <stop offset="1" stop-color="#1e2023"/>
    </linearGradient>

    <!-- ============ OLED display ============ -->
    <radialGradient id="glass" cx="0.42" cy="0.36" r="0.72">
      <stop offset="0" stop-color="#17212e"/>
      <stop offset="0.55" stop-color="#0a0f16"/>
      <stop offset="1" stop-color="#030507"/>
    </radialGradient>
    <radialGradient id="displayHalo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#a8caff" stop-opacity="0.28"/>
      <stop offset="0.6" stop-color="#6f9fe0" stop-opacity="0.07"/>
      <stop offset="1" stop-color="#5a86c8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glassSheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.30"/>
      <stop offset="0.4" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="0.62" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <filter id="digitGlow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="5" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="ledGlow" x="-300%" y="-300%" width="700%" height="700%">
      <feGaussianBlur stdDeviation="3.2" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>

    <!-- ============ atmosphere / grade ============ -->
    <radialGradient id="bloom" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff2d8" stop-opacity="0.7"/>
      <stop offset="0.45" stop-color="#ffe9c6" stop-opacity="0.24"/>
      <stop offset="1" stop-color="#ffe2b8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lightWash" x1="0" y1="0.1" x2="1" y2="0.85">
      <stop offset="0" stop-color="#fff0d4" stop-opacity="0.30"/>
      <stop offset="0.35" stop-color="#ffeccb" stop-opacity="0.11"/>
      <stop offset="0.62" stop-color="#ffe8c4" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="vignette" gradientUnits="userSpaceOnUse" cx="1120" cy="660" r="1620">
      <stop offset="0.45" stop-color="#160d04" stop-opacity="0"/>
      <stop offset="0.78" stop-color="#160d04" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#120a02" stop-opacity="0.44"/>
    </radialGradient>
    <linearGradient id="castShadow" gradientUnits="userSpaceOnUse" x1="1600" y1="1300" x2="2260" y2="1120">
      <stop offset="0" stop-color="#241608" stop-opacity="0.62"/>
      <stop offset="0.45" stop-color="#2a1b0c" stop-opacity="0.34"/>
      <stop offset="1" stop-color="#2e1e0e" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="contactShadow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#170e05" stop-opacity="0.72"/>
      <stop offset="0.55" stop-color="#1d1208" stop-opacity="0.4"/>
      <stop offset="1" stop-color="#221609" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="reflectionFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#120c06" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#120c06" stop-opacity="0"/>
    </linearGradient>

    <clipPath id="plateClip"><path d="${plate}"/></clipPath>
    <clipPath id="frontClip"><path d="${front}"/></clipPath>
    <clipPath id="wallClip"><rect x="0" y="0" width="${W}" height="${WALL_Y + 6}"/></clipPath>
    <clipPath id="counterClip"><rect x="0" y="${WALL_Y}" width="${W}" height="${H - WALL_Y}"/></clipPath>
    <clipPath id="glassClip"><circle cx="${n(P(0.8, 0.35)[0])}" cy="${n(P(0.8, 0.35)[1])}" r="66"/></clipPath>
    <clipPath id="dripClip"><path d="${dripGrate}"/></clipPath>
    <linearGradient id="fgFadeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="fgFade" maskUnits="userSpaceOnUse" x="0" y="1290" width="${W}" height="310">
      <rect x="0" y="1290" width="${W}" height="310" fill="url(#fgFadeGrad)"/>
    </mask>


  </defs>`;
}

/* ------------------------------------------------------------------ */
/* scene layers                                                        */
/* ------------------------------------------------------------------ */

/* plaster wall, sunlight wedge and crisp diagonal window-mullion shadows */
function wallLayer() {
  const rot = `rotate(-24 700 420)`; // sun enters high on the left, slanting down-right
  const beam = (x, w, o) =>
    `<rect x="${x}" y="-1800" width="${w}" height="2900" fill="#fff2d6" opacity="${o}"/>`;
  const mull = (x, w, o) =>
    `<rect x="${x}" y="-1800" width="${w}" height="2900" fill="#5f4a33" opacity="${o}"/>`;
  return `
  <g>
    <g filter="url(#blurWall)">
      <rect x="0" y="0" width="${W}" height="${WALL_Y + 12}" fill="url(#wallBase)"/>
      <rect x="0" y="0" width="${W}" height="${WALL_Y + 12}" fill="url(#wallVertical)"/>
    </g>

    <!-- diffuse diagonal sunbeams from the window, separated by mullion shadows -->
    <g transform="${rot}">
      <g filter="url(#blurBeam)">
        ${beam(700, 400, 0.5)}
        ${beam(1200, 360, 0.46)}
        ${beam(1680, 320, 0.3)}
        ${beam(2130, 150, 0.14)}
      </g>
      <g filter="url(#blurSun)">
        ${mull(930, 24, 0.28)}
        ${mull(1112, 28, 0.36)}
        ${mull(1588, 30, 0.36)}
        ${mull(2024, 26, 0.24)}
        <rect x="-800" y="-64" width="3600" height="34" fill="#5f4a33" opacity="0.3"/>
        <rect x="-800" y="176" width="3600" height="20" fill="#5f4a33" opacity="0.16"/>
      </g>
    </g>

    <!-- soft shadow thrown by the machine onto the wall -->
    <g filter="url(#blurWallShadow)">
      <path d="M 1690,372 L 2060,452 L 2250,884 L 1680,884 Z" fill="#4b3721" opacity="0.26"/>
    </g>

    <!-- plaster relief blended straight onto the lit wall (no isolating group) -->
    <rect x="0" y="0" width="${W}" height="${WALL_Y + 12}" filter="url(#plasterBlotch)" opacity="0.5" style="mix-blend-mode:soft-light"/>
    <rect x="0" y="0" width="${W}" height="${WALL_Y + 12}" filter="url(#plasterTrowel)" opacity="0.45" style="mix-blend-mode:soft-light"/>
    <rect x="0" y="0" width="${W}" height="${WALL_Y + 12}" filter="url(#plasterFine)" opacity="0.3" style="mix-blend-mode:overlay"/>
  </g>`;
}

/* smooth poly-line through points (quadratic midpoint chain) */
function smoothEdge(pts) {
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${n(pts[i][0])},${n(pts[i][1])} ${n(mx)},${n(my)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${n(last[0])},${n(last[1])}`;
}

/* closed band between two wavy edges */
function bandPath(topPts, botPts) {
  const dTop = smoothEdge(topPts);
  const rev = [...botPts].reverse();
  let dBot = ` L${n(rev[0][0])},${n(rev[0][1])}`;
  for (let i = 1; i < rev.length - 1; i++) {
    const mx = (rev[i][0] + rev[i + 1][0]) / 2;
    const my = (rev[i][1] + rev[i + 1][1]) / 2;
    dBot += ` Q${n(rev[i][0])},${n(rev[i][1])} ${n(mx)},${n(my)}`;
  }
  const last = rev[rev.length - 1];
  dBot += ` L${n(last[0])},${n(last[1])} Z`;
  return dTop + dBot;
}

/* honed travertine: perspective-scaled strata, pits, cavities */
function counterTexture() {
  const xs = [-150, 170, 490, 810, 1130, 1450, 1770, 2090, 2410, 2560];
  const palette = ['#b09472', '#c4a986', '#a18462', '#d2b996', '#b89c78', '#95795a', '#d9c2a0'];
  let out = '';
  let y = WALL_Y + 3;
  while (y < H + 140) {
    const p = Math.min(1, Math.max(0, (y - WALL_Y) / (H - WALL_Y)));
    const step = 8 + Math.pow(p, 1.6) * 62;
    const y2 = y + step * rr(0.7, 1.35);
    const amp = 2 + Math.pow(p, 1.3) * 12;
    const top = xs.map((x) => [x, y + rr(-amp, amp)]);
    const bot = xs.map((x) => [x, y2 + rr(-amp, amp)]);
    out += `<path d="${bandPath(top, bot)}" fill="${pick(palette)}" opacity="${n(rr(0.1, 0.26))}"/>`;
    if (rand() < 0.42) {
      out += `<path d="${smoothEdge(top)}" fill="none" stroke="${pick(palette)}" stroke-width="${n(0.7 + p * 2.4)}" opacity="${n(rr(0.14, 0.3))}"/>`;
    }
    y = y2 - rr(0, step * 0.12);
  }
  /* small pits with occasional lit rim */
  for (let i = 0; i < 420; i++) {
    const px = rr(-120, W + 120);
    const py = rr(WALL_Y + 8, H + 140);
    const p = Math.min(1, (py - WALL_Y) / (H - WALL_Y));
    const s = 0.3 + Math.pow(p, 1.45) * 2.1;
    const rx = rr(1.5, 6.5) * s;
    const ry = rx * rr(0.32, 0.62);
    const rot = rr(-14, 14);
    if (rand() < 0.4) {
      out += `<ellipse cx="${n(px + rx * 0.55)}" cy="${n(py + ry * 0.8)}" rx="${n(rx)}" ry="${n(ry)}" fill="#faeeda" opacity="${n(rr(0.16, 0.4))}" transform="rotate(${n(rot)} ${n(px)} ${n(py)})"/>`;
    }
    out += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(rx)}" ry="${n(ry)}" fill="${pick(['#7d6647', '#8a7252', '#6f5a3e'])}" opacity="${n(rr(0.22, 0.54))}" transform="rotate(${n(rot)} ${n(px)} ${n(py)})"/>`;
  }
  /* elongated horizontal cavities */
  for (let i = 0; i < 60; i++) {
    const px = rr(-80, W + 80);
    const py = rr(WALL_Y + 24, H + 130);
    const p = Math.min(1, (py - WALL_Y) / (H - WALL_Y));
    const s = 0.4 + Math.pow(p, 1.3) * 1.6;
    const rx = rr(12, 36) * s;
    const ry = rx * rr(0.12, 0.3);
    out += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(rx)}" ry="${n(ry)}" fill="#8b7353" opacity="${n(rr(0.16, 0.36))}" transform="rotate(${n(rr(-4, 4))} ${n(px)} ${n(py)})"/>`;
  }
  return out;
}

/* travertine countertop + contact/cast shadows + blurred foreground band */
function counterLayer(tex) {
  /* broad tonal clouds so the stone never reads as flat planks */
  const tones = ['#b79a76', '#d9c3a1', '#c2a884', '#e6d5b8', '#a98c6a', '#cfb792'];
  let blotches = '';
  for (let i = 0; i < 16; i++) {
    const bx = rr(-80, W + 80);
    const by = rr(WALL_Y + 20, H + 120);
    const p = Math.min(1, (by - WALL_Y) / (H - WALL_Y));
    blotches += `<ellipse cx="${n(bx)}" cy="${n(by)}" rx="${n(rr(140, 420) * (0.5 + p * 0.8))}" ry="${n(rr(26, 70) * (0.5 + p * 0.9))}" fill="${pick(tones)}" opacity="${n(rr(0.14, 0.3))}" filter="url(#blurS3)"/>`;
  }
  return `
  <g clip-path="url(#counterClip)">
    <!-- honed travertine surface -->
    <g filter="url(#blurCounter)">
      <rect x="-150" y="${WALL_Y}" width="${W + 300}" height="${H - WALL_Y + 180}" fill="url(#counterBase)"/>
      ${blotches}
      ${tex}
    </g>
    <rect x="0" y="${WALL_Y}" width="${W}" height="${H - WALL_Y}" filter="url(#plasterFine)" opacity="0.16" style="mix-blend-mode:overlay"/>
    <rect x="0" y="${WALL_Y}" width="${W}" height="${H - WALL_Y}" fill="url(#counterLightPool)"/>

    <!-- wall / counter junction: dark seam plus soft occlusion on the stone -->
    <rect x="0" y="${WALL_Y}" width="${W}" height="54" fill="url(#junctionShade)"/>
    <rect x="0" y="${WALL_Y - 6}" width="${W}" height="12" fill="#3d2f1e" opacity="0.42" filter="url(#blur2)"/>

    <!-- faint reflection of the machine on the honed stone -->
    <rect x="852" y="1294" width="762" height="180" fill="url(#reflectionFade)" filter="url(#blurS2)"/>

    <!-- cast shadow falling to the right -->
    <path d="M 1610,1296 L 1744,1128 L 2250,1080 L 2310,1180 L 1930,1345 L 1500,1340 Z" fill="url(#castShadow)" filter="url(#blurS2)"/>
    <path d="M 1600,1292 L 1742,1128 L 1880,1168 L 1740,1340 Z" fill="#231608" opacity="0.40" filter="url(#blurS1)"/>

    <!-- contact shadows under the base -->
    <ellipse cx="1232" cy="1318" rx="540" ry="52" fill="url(#contactShadow)" filter="url(#blurS2)"/>
    <ellipse cx="1228" cy="1322" rx="420" ry="26" fill="#150d06" opacity="0.62" filter="url(#blurS1)"/>

    <!-- soft shadow under the portafilter handle -->
    <ellipse cx="705" cy="1352" rx="170" ry="24" fill="#1c1208" opacity="0.30" filter="url(#blurS2)"/>
  </g>

  <!-- out-of-focus foreground band of the countertop (shallow depth of field) -->
  <g clip-path="url(#counterClip)">
    <g mask="url(#fgFade)">
      <g filter="url(#blurFg)">
        <g filter="url(#blurCounter)">
          <rect x="-150" y="${WALL_Y}" width="${W + 300}" height="${H - WALL_Y + 180}" fill="url(#counterBase)"/>
          ${tex}
        </g>
        <rect x="0" y="${WALL_Y}" width="${W}" height="${H - WALL_Y}" fill="url(#counterLightPool)"/>
      </g>
    </g>
  </g>`;
}

/* mappings on the top face and right side face */
const T = (u, v) => lerp(lerp(FL, FR, u), lerp(BTL, BTR, u), v);
const S = (u, v) => lerp(lerp(FR, BTR, u), lerp(BR, BBR, u), v);

/* matte-black anodized top face + right side face */
function machineTop() {
  const topPath = poly([FL, FR, BTR, BTL]);
  const recess = roundedQuad([T(0.085, 0.13), T(0.915, 0.13), T(0.915, 0.9), T(0.085, 0.9)], 16);
  return `
  <g>
    <path d="${topPath}" fill="url(#topFace)"/>
    <path d="${recess}" fill="url(#topRecess)"/>
    <path d="${recess}" fill="none" stroke="#0a0b0d" stroke-width="3" opacity="0.75"/>
    <path d="${topPath}" fill="url(#topSheen)"/>
    <path d="${topPath}" filter="url(#anodize)" opacity="0.12" style="mix-blend-mode:overlay"/>
    <line x1="${FL[0]}" y1="${FL[1]}" x2="${FR[0]}" y2="${FR[1]}" stroke="#d6dde6" stroke-width="3" opacity="0.40" filter="url(#blur1)"/>
    <line x1="${FL[0]}" y1="${FL[1]}" x2="${BTL[0]}" y2="${BTL[1]}" stroke="#e8eef4" stroke-width="4" opacity="0.48" filter="url(#blur1)"/>
    <line x1="${FR[0]}" y1="${FR[1]}" x2="${BTR[0]}" y2="${BTR[1]}" stroke="#f0e2cc" stroke-width="3" opacity="0.34" filter="url(#blur1)"/>
  </g>`;
}

function machineSide() {
  const sidePath = poly([FR, BTR, BBR, BR]);
  const streak = poly([S(0.1, 0.02), S(0.28, 0.02), S(0.28, 0.98), S(0.1, 0.98)]);
  const streak2 = poly([S(0.52, 0.05), S(0.58, 0.05), S(0.58, 0.95), S(0.52, 0.95)]);
  return `
  <g>
    <path d="${sidePath}" fill="url(#sideFace)"/>
    <path d="${streak}" fill="#93a3b5" opacity="0.06"/>
    <path d="${streak2}" fill="#b7c3cf" opacity="0.045"/>
    <path d="${sidePath}" filter="url(#anodize)" opacity="0.2" style="mix-blend-mode:overlay"/>
    <line x1="${FR[0]}" y1="${FR[1]}" x2="${BR[0]}" y2="${BR[1]}" stroke="#8b95a0" stroke-width="2.5" opacity="0.30" filter="url(#blur1)"/>
    <line x1="${BTR[0]}" y1="${BTR[1]}" x2="${BBR[0]}" y2="${BBR[1]}" stroke="#b9c3cd" stroke-width="3" opacity="0.16" filter="url(#blur1)"/>
  </g>`;
}

/* brushed-steel fascia, engraved AURELIA wordmark and the round OLED */
function fasciaLayer() {
  const platePath = roundedQuad(
    [P(0.055, 0.225), P(0.945, 0.225), P(0.945, 0.475), P(0.055, 0.475)],
    10,
  );

  /* brushed hairlines following the plate perspective */
  let brush = '';
  for (let i = 0; i < 86; i++) {
    const v = rr(0.225, 0.475);
    const a = P(-0.02, v);
    const b = P(1.02, v);
    const light = rand() < 0.5;
    brush += `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${light ? '#ffffff' : '#1a1917'}" stroke-width="${n(rr(0.8, 2.4))}" opacity="${n(light ? rr(0.05, 0.2) : rr(0.04, 0.13))}"/>`;
  }
  for (let i = 0; i < 16; i++) {
    const v = rr(0.225, 0.475);
    const a = P(rr(-0.02, 0.08), v);
    const b = P(rr(0.9, 1.02), v);
    const light = rand() < 0.5;
    brush += `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${light ? '#ffffff' : '#1a1917'}" stroke-width="${n(rr(5, 15))}" opacity="${n(light ? rr(0.03, 0.08) : rr(0.03, 0.07))}"/>`;
  }

  /* engraving baseline angle */
  const t0 = P(0.115, 0.379);
  const t1 = P(0.7, 0.379);
  const ang = (Math.atan2(t1[1] - t0[1], t1[0] - t0[0]) * 180) / Math.PI;

  return `
  <g>
    <!-- soft drop shadow of the plate on the black body -->
    <path d="${platePath}" fill="#000000" opacity="0.55" transform="translate(0,7)" filter="url(#blur4)"/>
    <!-- plate -->
    <path d="${platePath}" fill="url(#plateSteel)"/>
    <g clip-path="url(#plateClip)">
      ${brush}
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#plateShade)"/>
      <!-- engraved wordmark: light lower lip + dark groove + inner shadow -->
      <g transform="translate(${n(t0[0])},${n(t0[1])}) rotate(${n(ang)})">
        <text x="0" y="2" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="66" font-weight="300" letter-spacing="19" fill="#ffffff" opacity="0.6">AURELIA</text>
        <text x="0" y="0" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="66" font-weight="300" letter-spacing="19" fill="#413f3b" opacity="0.95">AURELIA</text>
        <text x="0" y="-1.8" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="66" font-weight="300" letter-spacing="19" fill="#0d0c0a" opacity="0.4">AURELIA</text>
      </g>
    </g>
    <!-- engraved rim -->
    <path d="${platePath}" fill="none" stroke="#131211" stroke-width="2.5" opacity="0.55"/>
    <path d="${platePath}" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.35" transform="translate(0,2)" clip-path="url(#plateClip)"/>

    ${display()}
  </g>`;
}

/* circular OLED showing 93°C */
function display() {
  const C = P(0.8, 0.352);
  const a0 = P(0.055, 0.35);
  const a1 = P(0.945, 0.35);
  const ang = (Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) * 180) / Math.PI;

  let ticks = '';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const r1 = major ? 51 : 55;
    const r2 = 60;
    ticks += `<line x1="${n(Math.cos(a) * r1)}" y1="${n(Math.sin(a) * r1)}" x2="${n(Math.cos(a) * r2)}" y2="${n(Math.sin(a) * r2)}" stroke="#cfe0f5" stroke-width="${major ? 1.9 : 1.1}" opacity="${major ? 0.5 : 0.28}"/>`;
  }

  return `
    <g transform="translate(${n(C[0])},${n(C[1])}) rotate(${n(ang)})">
      <circle r="82" fill="#05060a" opacity="0.6" filter="url(#blur4)"/>
      <circle r="74" fill="#191a1d"/>
      <circle r="74" fill="none" stroke="#0a0b0c" stroke-width="2" opacity="0.8"/>
      <circle r="70" fill="#0e0f11" stroke="#5c6066" stroke-width="1.6"/>
      <circle r="66" fill="url(#glass)"/>
      <circle r="66" fill="url(#displayHalo)"/>
      ${ticks}
      <g filter="url(#digitGlow)" opacity="0.9">
        <text x="-4" y="20" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="58" font-weight="300" letter-spacing="1.5" fill="#93bcff">93<tspan font-size="26" dy="-21" dx="1.5">°C</tspan></text>
      </g>
      <text x="-4" y="20" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="58" font-weight="300" letter-spacing="1.5" fill="#f4f8ff">93<tspan font-size="26" dy="-21" dx="1.5">°C</tspan></text>
      <circle r="66" fill="url(#glassSheen)" opacity="0.85"/>
      <!-- rim light on the bezel from the window side -->
      <path d="M -52,-52 A 74,74 0 0 1 40,-62" fill="none" stroke="#c9d2dc" stroke-width="2" opacity="0.5" filter="url(#blur1)"/>
    </g>`;
}

/* vents, group head, portafilter, drip tray (drawn inside the front-face clip)
   and the handle (drawn outside the clip so it can project past the body) */
function groupLayer() {
  const u = 0.32;

  let vents = '';
  for (let i = 0; i < 7; i++) {
    const v0 = 0.585 + i * 0.021;
    vents += `<path d="${roundedQuad([P(0.6, v0), P(0.905, v0), P(0.905, v0 + 0.0105), P(0.6, v0 + 0.0105)], 5)}" fill="#050506" opacity="0.8"/>`;
    vents += `<path d="${roundedQuad([P(0.6, v0 + 0.0105), P(0.905, v0 + 0.0105), P(0.905, v0 + 0.0135), P(0.6, v0 + 0.0135)], 2)}" fill="#ffffff" opacity="0.055"/>`;
  }

  const led = P(0.105, 0.518);

  /* group head stack */
  const neck = roundedQuad([P(0.243, 0.478), P(0.397, 0.478), P(0.397, 0.567), P(0.243, 0.567)], 4);
  const gT = P(u, 0.568);
  const gB = P(u, 0.762);
  const rxT = 84, ryT = 20, rxB = 92, ryB = 25;
  const body = `M${n(gT[0] - rxT)},${n(gT[1])} L${n(gB[0] - rxB)},${n(gB[1])} A${rxB},${ryB} 0 0 0 ${n(gB[0] + rxB)},${n(gB[1])} L${n(gT[0] + rxT)},${n(gT[1])} A${rxT},${ryT} 0 0 0 ${n(gT[0] - rxT)},${n(gT[1])} Z`;
  const ring = P(u, 0.776);
  const rxR = 102, ryR = 26;
  const bkTop = P(u, 0.78);
  const bkBot = P(u, 0.824);
  const rxKT = 100, ryKT = 26, rxKB = 86, ryKB = 20;
  const basket = `M${n(bkTop[0] - rxKT)},${n(bkTop[1])} L${n(bkBot[0] - rxKB)},${n(bkBot[1])} A${rxKB},${ryKB} 0 0 0 ${n(bkBot[0] + rxKB)},${n(bkBot[1])} L${n(bkTop[0] + rxKT)},${n(bkTop[1])} A${rxKT},${ryKT} 0 0 0 ${n(bkTop[0] - rxKT)},${n(bkTop[1])} Z`;

  let spouts = '';
  const spoutH = P(u, 0.868)[1] - (bkBot[1] + 4);
  for (const s of [-1, 1]) {
    const sx = bkBot[0] + s * 36;
    const y0 = bkBot[1] + 4;
    spouts += `<path d="M${n(sx - 13)},${n(y0)} L${n(sx + 13)},${n(y0)} L${n(sx + 6)},${n(y0 + spoutH)} L${n(sx - 6)},${n(y0 + spoutH)} Z" fill="url(#spoutGrad)"/>`;
    spouts += `<ellipse cx="${n(sx)}" cy="${n(y0 + spoutH)}" rx="6" ry="2.6" fill="#0a0b0c"/>`;
  }

  /* drip tray */
  const trayRecess = roundedQuad([P(0.04, 0.872), P(0.96, 0.872), P(0.96, 0.978), P(0.04, 0.978)], 12);
  const grate = roundedQuad([P(0.075, 0.889), P(0.925, 0.889), P(0.925, 0.957), P(0.075, 0.957)], 8);
  let slots = '';
  for (const vr of [0.8995, 0.917, 0.9345, 0.951]) {
    for (let i = 0; i < 23; i++) {
      const uc = 0.092 + i * 0.0366;
      const w = 0.0245, h = 0.0112;
      slots += `<path d="${roundedQuad([P(uc - w / 2, vr - h / 2), P(uc + w / 2, vr - h / 2), P(uc + w / 2, vr + h / 2), P(uc - w / 2, vr + h / 2)], 3)}" fill="#050606" opacity="0.92"/>`;
    }
  }

  /* portafilter handle geometry */
  const A = [ring[0] - 96, ring[1] + 3];
  const B = [A[0] - 330, A[1] + 124];
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
  const px = -uy, py = ux;
  const rA = 24, rB = 31;
  const a1 = [A[0] + px * rA, A[1] + py * rA], a2 = [A[0] - px * rA, A[1] - py * rA];
  const b1 = [B[0] + px * rB, B[1] + py * rB], b2 = [B[0] - px * rB, B[1] - py * rB];
  const handlePath = `M${n(a1[0])},${n(a1[1])} L${n(b1[0])},${n(b1[1])} A${rB},${rB} 0 0 0 ${n(b2[0])},${n(b2[1])} L${n(a2[0])},${n(a2[1])} A${rA},${rA} 0 0 0 ${n(a1[0])},${n(a1[1])} Z`;
  const mid = lerp(A, B, 0.5);
  const hp = [mid[0] + px * 36, mid[1] + py * 36];
  const hq = [mid[0] - px * 36, mid[1] - py * 36];
  const cp = [A[0] + px * 30, A[1] + py * 30];
  const cq = [A[0] - px * 30, A[1] - py * 30];
  const hl1 = [A[0] + ux * len * 0.16 + px * rA * 0.8, A[1] + uy * len * 0.16 + py * rA * 0.8];
  const hl2 = [A[0] + ux * len * 0.9 + px * rB * 0.78, A[1] + uy * len * 0.9 + py * rB * 0.78];

  const inFront = `
    <!-- ventilation slits -->
    ${vents}
    <!-- power LED -->
    <circle cx="${n(led[0])}" cy="${n(led[1])}" r="8" fill="none" stroke="#2a2c30" stroke-width="2"/>
    <circle cx="${n(led[0])}" cy="${n(led[1])}" r="4.4" fill="#ffb45a" filter="url(#ledGlow)"/>
    <!-- ambient occlusion under the group head -->
    <ellipse cx="${n(gB[0])}" cy="${n(gB[1] + 14)}" rx="126" ry="32" fill="#000000" opacity="0.55" filter="url(#blurS2)"/>
    <!-- group head neck and body -->
    <path d="${neck}" fill="url(#neckSteel)"/>
    <path d="${body}" fill="url(#groupSteel)"/>
    <ellipse cx="${n(gB[0])}" cy="${n(gB[1])}" rx="${rxB}" ry="${ryB}" fill="#15171b"/>
    <ellipse cx="${n(gT[0])}" cy="${n(gT[1])}" rx="${rxT}" ry="${ryT}" fill="#9aa1aa"/>
    <ellipse cx="${n(gT[0])}" cy="${n(gT[1] + 1)}" rx="${rxT - 28}" ry="${ryT - 11}" fill="#1b1e22"/>
    <ellipse cx="${n(gT[0] - 30)}" cy="${n(gT[1] - 4)}" rx="22" ry="5" fill="#ffffff" opacity="0.34" filter="url(#blur2)"/>
    <!-- portafilter: chrome locking ring + basket -->
    <ellipse cx="${n(ring[0])}" cy="${n(ring[1])}" rx="${rxR}" ry="${ryR}" fill="url(#chromeRing)"/>
    <ellipse cx="${n(ring[0])}" cy="${n(ring[1] + 2)}" rx="${rxR - 12}" ry="${ryR - 7}" fill="#101215"/>
    <path d="${basket}" fill="url(#basketSteel)"/>
    <ellipse cx="${n(bkBot[0])}" cy="${n(bkBot[1])}" rx="${rxKB}" ry="${ryKB}" fill="#0e0f11"/>
    ${spouts}
    <!-- recessed drip tray with perforated steel grate -->
    <path d="${trayRecess}" fill="#08090a"/>
    <path d="${trayRecess}" fill="none" stroke="#000000" stroke-width="5" opacity="0.6"/>
    <path d="${grate}" fill="url(#traySteel)"/>
    <g clip-path="url(#dripClip)">
      ${slots}
      <path d="${poly([P(0.075, 0.889), P(0.45, 0.889), P(0.375, 0.957), P(0.075, 0.957)])}" fill="#ffffff" opacity="0.07"/>
    </g>
    <path d="${grate}" fill="none" stroke="#0a0b0c" stroke-width="4" opacity="0.7"/>`;

  const outside = `
    <!-- portafilter handle projecting toward the viewer -->
    <path d="${handlePath}" fill="#000000" opacity="0.5" transform="translate(-10,22)" filter="url(#blurS2)"/>
    <path d="${handlePath}" fill="url(#handleGrad)"/>
    <path d="${handlePath}" fill="none" stroke="#000000" stroke-width="2" opacity="0.45"/>
    <line x1="${n(hl1[0])}" y1="${n(hl1[1])}" x2="${n(hl2[0])}" y2="${n(hl2[1])}" stroke="#dfe6ee" stroke-width="5" opacity="0.26" filter="url(#blur2)"/>
    <line x1="${n(A[0] + ux * 3)}" y1="${n(A[1] + uy * 3)}" x2="${n(A[0] + ux * 38)}" y2="${n(A[1] + uy * 38)}" stroke="url(#collarGrad)" stroke-width="50" stroke-linecap="round"/>`;

  return { inFront, outside, hp, hq, cp, cq };
}

/* chrome steam wand curving down the right flank of the machine */
function steamWand() {
  const s0 = S(0.2, 0.24);
  const x0 = s0[0], y0 = s0[1];
  const d = `M ${n(x0)},${n(y0)} C ${n(x0 + 92)},${n(y0 + 8)} ${n(x0 + 116)},${n(y0 + 74)} ${n(x0 + 114)},${n(y0 + 142)} C ${n(x0 + 112)},${n(y0 + 250)} ${n(x0 + 118)},${n(y0 + 410)} ${n(x0 + 92)},${n(y0 + 520)} L ${n(x0 + 80)},${n(y0 + 588)}`;
  return `
  <g>
    <path d="${d}" fill="none" stroke="#231a10" stroke-width="22" opacity="0.4" transform="translate(12,18)" filter="url(#blur4)"/>
    <path d="${d}" fill="none" stroke="url(#wandSteel)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#ffffff" stroke-width="2.6" opacity="0.3" transform="translate(-4,-1)" filter="url(#blur1)"/>
    <circle cx="${n(x0)}" cy="${n(y0)}" r="20" fill="#1e2126" stroke="#6c737c" stroke-width="2"/>
    <circle cx="${n(x0)}" cy="${n(y0)}" r="8" fill="url(#wandSteel)"/>
    <ellipse cx="${n(x0 + 80)}" cy="${n(y0 + 592)}" rx="10" ry="4.5" fill="#0c0d0f"/>
  </g>`;
}

/* the whole espresso machine, back to front */
function machineLayer() {
  const frontPath = roundedQuad([FL, FR, BR, BL], 16);
  const g = groupLayer();
  return `
  <defs>
    <linearGradient id="handleGrad" gradientUnits="userSpaceOnUse" x1="${n(g.hp[0])}" y1="${n(g.hp[1])}" x2="${n(g.hq[0])}" y2="${n(g.hq[1])}">
      <stop offset="0" stop-color="#5b5f66"/>
      <stop offset="0.16" stop-color="#2f3136"/>
      <stop offset="0.5" stop-color="#17181b"/>
      <stop offset="0.84" stop-color="#0b0c0e"/>
      <stop offset="1" stop-color="#2a251d"/>
    </linearGradient>
    <linearGradient id="collarGrad" gradientUnits="userSpaceOnUse" x1="${n(g.cp[0])}" y1="${n(g.cp[1])}" x2="${n(g.cq[0])}" y2="${n(g.cq[1])}">
      <stop offset="0" stop-color="#8a9098"/>
      <stop offset="0.22" stop-color="#e8ecf0"/>
      <stop offset="0.5" stop-color="#70767e"/>
      <stop offset="0.78" stop-color="#22252a"/>
      <stop offset="1" stop-color="#4a4032"/>
    </linearGradient>
    <linearGradient id="spoutGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#1c1e22"/>
      <stop offset="0.28" stop-color="#b3b9c0"/>
      <stop offset="0.5" stop-color="#585d64"/>
      <stop offset="0.78" stop-color="#181a1d"/>
      <stop offset="1" stop-color="#2f2c26"/>
    </linearGradient>
  </defs>
  ${machineTop()}
  ${machineSide()}
  <g clip-path="url(#frontClip)">
    <path d="${frontPath}" fill="url(#frontBody)"/>
    <path d="${frontPath}" fill="url(#frontSheen)"/>
    <path d="${frontPath}" filter="url(#anodize)" opacity="0.14" style="mix-blend-mode:overlay"/>
    <line x1="${FL[0]}" y1="${FL[1]}" x2="${BL[0]}" y2="${BL[1]}" stroke="url(#leftEdgeLight)" stroke-width="9" filter="url(#blur1)"/>
    <line x1="${BL[0]}" y1="${BL[1]}" x2="${BR[0]}" y2="${BR[1]}" stroke="#e8c595" stroke-width="7" opacity="0.26" filter="url(#blur2)"/>
    <!-- studio softbox reflection drifting across the anodised face -->
    <rect x="640" y="-240" width="1100" height="1250" fill="url(#softbox)" transform="rotate(-19 1000 780)" style="mix-blend-mode:screen"/>
    <!-- the lower face falls into shade, with a warm bounce from the stone -->
    <path d="${frontPath}" fill="url(#frontBottomShade)"/>
    <path d="${frontPath}" fill="url(#frontBounce)"/>
    ${g.inFront}
    ${fasciaLayer()}
  </g>
  ${g.outside}
  ${steamWand()}`;
}

/* window bloom, soft light wash and dust motes drifting in the sunbeam */
function atmosphereLayer() {
  let motes = '';
  for (let i = 0; i < 70; i++) {
    const x = rr(40, 1520);
    const y = rr(60, 1180);
    const r = rr(0.9, 3.1);
    motes += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fff6e4" opacity="${n(rr(0.08, 0.32))}"${r > 2.2 ? ' filter="url(#blur2)"' : ''}/>`;
  }
  return `
  <g style="mix-blend-mode:screen">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#lightWash)"/>
    <circle cx="140" cy="180" r="1050" fill="url(#bloom)" opacity="0.6"/>
  </g>
  <g>${motes}</g>`;
}

/* natural colour grade: warm soft-light wash, fine grain, lens vignette */
function gradeLayer() {
  return `
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffd39a" opacity="0.1" style="mix-blend-mode:soft-light"/>
  <rect x="0" y="0" width="${W}" height="${H}" filter="url(#grain)" opacity="0.1" style="mix-blend-mode:overlay"/>
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#vignette)"/>`;
}

function buildSvg() {
  const tex = counterTexture();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
${defs()}
  <rect width="${W}" height="${H}" fill="#d9c9b0"/>
${wallLayer()}
${counterLayer(tex)}
${machineLayer()}
${atmosphereLayer()}
${gradeLayer()}
</svg>`;
}

/* ------------------------------------------------------------------ */
/* render pipeline: HTML -> headless Chrome -> sharp                   */
/* ------------------------------------------------------------------ */
function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const hit = candidates.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('No Chrome/Edge binary found for rasterisation');
  return hit;
}

async function main() {
  const svg = buildSvg();
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>AURELIA</title>
<style>html,body{margin:0;padding:0;background:#000;overflow:hidden}svg{display:block;width:${W}px;height:${H}px}</style>
</head><body>${svg}</body></html>`;
  const htmlPath = path.join(__dirname, 'aurelia-espresso.html');
  const rawPath = path.join(__dirname, 'aurelia-espresso-raw.png');
  fs.writeFileSync(htmlPath, html, 'utf8');

  const browser = findBrowser();
  const res = spawnSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--disable-extensions',
      `--user-data-dir=${path.join(process.env.TEMP || process.cwd(), 'aurelia-chrome-profile')}`,
      '--force-device-scale-factor=1',
      `--window-size=${W},${H}`,
      '--virtual-time-budget=8000',
      `--screenshot=${rawPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { encoding: 'utf8', timeout: 240000 },
  );
  if (!fs.existsSync(rawPath)) {
    throw new Error(`Chrome produced no screenshot.\n${res.stderr || ''}\n${res.stdout || ''}`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const meta = await sharp(rawPath).metadata();
  console.log(`raw render: ${meta.width}x${meta.height}`);

  const graded = () =>
    sharp(rawPath)
      .resize(W, H, { fit: 'cover' })
      .linear(1.07, -9)
      .modulate({ saturation: 1.12, brightness: 1.0 })
      .sharpen({ sigma: 0.8 });

  await graded().png({ compressionLevel: 9 }).toFile(path.join(OUT_DIR, 'aurelia-espresso.png'));
  await graded()
    .jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
    .toFile(path.join(OUT_DIR, 'aurelia-espresso.jpg'));

  console.log(`written: ${path.join(OUT_DIR, 'aurelia-espresso.png')}`);
  console.log(`written: ${path.join(OUT_DIR, 'aurelia-espresso.jpg')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


