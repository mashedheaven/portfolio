import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ================================================================
   Content you might want to edit
   ================================================================ */
const CONTENT = {
  portfolioUrl: 'Main.dc.html',
  volunteering: [
    ['Special Olympics Singapore', 'Recognised at the National Games 2025 as an HP community group leader'],
    ['Digital literacy for seniors', 'HP community programmes'],
    ['Teaching assistant, Explorer Junior', 'Taught kids tech with Minecraft and Tinkercad'],
    ['Singapore–Vietnam Youth Leaders Exchange', 'Singapore delegate, National Youth Council'],
  ],
  hobbies: ['Cycling', 'Running', 'Movies & series', 'Animals', 'Memes', 'Tech'],
  youtube: [
    ['Documentaries', ['Fern']],
    ['Tech & what’s next', ['Linus Tech Tips', 'MKBHD', 'Mrwhosetheboss']],
    ['Just for fun', ['PewDiePie']],
  ],
  tv: ['Sci-fi worlds', 'Edge-of-seat thrillers', 'Docuseries', 'Feel-good comedies', 'Animated favourites'],
};

const COL = { ink: '#11130F', paper: '#F4F5F0', acc: '#C9F24D', muted: '#8F9488', soft: '#B4B9AD', dark: '#151812' };
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONT_D = "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif";
const FONT_M = "'JetBrains Mono', ui-monospace, Menlo, monospace";
const FONT_B = "'Inter', system-ui, sans-serif";

/* ================================================================
   Renderer, scene, camera
   ================================================================ */
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  const d = document.createElement('div');
  d.className = 'fallback';
  d.innerHTML = '<p>Your browser can’t show the 3D room.<br><a href="' + CONTENT.portfolioUrl + '">Open the portfolio instead →</a></p>';
  document.body.appendChild(d);
  throw e;
}
// Touch devices get a lighter render (lower pixel ratio, smaller shadow map) to keep phones cool
const COARSE = window.matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, COARSE ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 80);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 2.2;
controls.maxDistance = 13;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.38;
controls.minAzimuthAngle = -0.2;
controls.maxAzimuthAngle = 1.75;
controls.screenSpacePanning = true;
controls.enabled = false;

/* ================================================================
   Helpers
   ================================================================ */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...o });
function put(parent, mesh, x = 0, y = 0, z = 0) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
const Box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
function RBox(w, h, d, r, m) {
  const rr = Math.min(r, Math.min(w, h, d) / 2 * 0.96);
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rr), m);
}
const Cyl = (rt, rb, h, m, s = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m);
const Sph = (r, m, ws = 24, hs = 16) => new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m);
function Tube(a, b, r, m, parent) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  if (parent) parent.add(mesh);
  return mesh;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.userData.g = g;
  t.userData.draw = draw;
  return t;
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t;
  }
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}
function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/* ================================================================
   Interactivity registry
   ================================================================ */
const interactives = [];
function register(root, info) {
  root.userData.info = info;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.root = root;
    if (Array.isArray(o.material)) o.material = o.material.map((m) => m.clone());
    else if (o.material) o.material = o.material.clone();
  });
  interactives.push(root);
  return root;
}
function setHighlight(root, on) {
  if (!root) return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m || !m.emissive || m.userData.noHL) return;
      if (m.userData.e0 === undefined) m.userData.e0 = m.emissive.getHex();
      m.emissive.setHex(on ? 0x2c3214 : m.userData.e0);
    });
  });
}

/* ================================================================
   Textures drawn on canvas
   ================================================================ */
function floorTexture() {
  const t = canvasTex(1024, 1024, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 173) % 400);
      while (x < w) {
        const len = 380 + Math.random() * 240;
        const l = 62 + Math.random() * 8;
        g.fillStyle = `hsl(${28 + Math.random() * 6}, ${38 + Math.random() * 8}%, ${l}%)`;
        g.fillRect(x, r * rh, len, rh);
        g.globalAlpha = 0.08;
        for (let i = 0; i < 14; i++) {
          g.fillStyle = Math.random() > 0.5 ? '#6b4a2a' : '#fff4e0';
          g.fillRect(x, r * rh + Math.random() * rh, len, 1 + Math.random() * 2);
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(70,45,25,0.45)';
        g.fillRect(x, r * rh, 3, rh);
        x += len;
      }
      g.fillStyle = 'rgba(70,45,25,0.5)';
      g.fillRect(0, r * rh, w, 3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 1.8);
  return t;
}

function rugTexture() {
  return canvasTex(512, 512, (g, w) => {
    const c = w / 2;
    const rings = ['#2b3026', '#3a4033', COL.acc, '#3a4033', '#e9e6dc', '#3a4033', '#2b3026'];
    rings.forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(c, c, c - i * 30, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = '#2b3026';
    g.beginPath(); g.arc(c, c, 40, 0, Math.PI * 2); g.fill();
  });
}

function skyTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#6f9fd8');
    grd.addColorStop(0.55, '#f6c58f');
    grd.addColorStop(1, '#f08a5d');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,0.9)';
    g.beginPath(); g.arc(w * 0.68, h * 0.62, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4b5a4a';
    let x = 0;
    while (x < w) {
      const bw = 30 + Math.random() * 50, bh = 60 + Math.random() * 140;
      g.fillRect(x, h - bh, bw, bh);
      x += bw + 4;
    }
    g.fillStyle = '#3c6b3f';
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.random() * w, h - 10, 30 + Math.random() * 30, 0, Math.PI * 2); g.fill(); }
  });
}

function nightSkyTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#0a1230');
    grd.addColorStop(0.6, '#1c2a55');
    grd.addColorStop(1, '#3b3563');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,255,255,${rand(0.35, 1).toFixed(2)})`;
      g.beginPath(); g.arc(rand(0, w), rand(0, h * 0.65), rand(0.6, 1.8), 0, Math.PI * 2); g.fill();
    }
    const glow = g.createRadialGradient(w * 0.3, h * 0.28, 10, w * 0.3, h * 0.28, 95);
    glow.addColorStop(0, 'rgba(246,241,216,0.35)');
    glow.addColorStop(1, 'rgba(246,241,216,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6f1d8';
    g.beginPath(); g.arc(w * 0.3, h * 0.28, 30, 0, Math.PI * 2); g.fill();
    // Skyline with lit windows
    let x = 0;
    while (x < w) {
      const bw = 30 + Math.random() * 50, bh = 60 + Math.random() * 140;
      g.fillStyle = '#0d1222'; g.fillRect(x, h - bh, bw, bh);
      for (let wy = h - bh + 8; wy < h - 8; wy += 14) {
        for (let wx = x + 5; wx < x + bw - 8; wx += 10) {
          if (Math.random() < 0.28) { g.fillStyle = Math.random() < 0.8 ? '#ffd27a' : '#9fd3ff'; g.fillRect(wx, wy, 4, 6); }
        }
      }
      x += bw + 4;
    }
  });
}

function earthTexture() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#2f7fbf'; g.fillRect(0, 0, w, h);
    const blobs = [[80, 80, 50], [120, 150, 40], [260, 90, 60], [290, 160, 45], [400, 110, 55], [430, 190, 30], [200, 220, 40]];
    g.fillStyle = '#5aa04a';
    blobs.forEach(([x, y, r]) => {
      for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(x + rand(-r, r) * 0.6, y + rand(-r, r) * 0.5, r * rand(0.3, 0.6), 0, Math.PI * 2); g.fill(); }
    });
    g.fillStyle = '#f4f5f0'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
  });
}

function monitorTexture() {
  return canvasTex(1280, 800, (g, w, h) => {
    g.fillStyle = COL.paper; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(17,19,15,0.12)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 44); g.lineTo(w, 44); g.moveTo(0, 116); g.lineTo(w, 116); g.stroke();
    g.fillStyle = '#565A52'; g.font = `500 17px ${FONT_M}`;
    g.fillText('ENGINEERING PORTFOLIO · 2026', 56, 29);
    g.fillText('STATUS', 1060, 29);
    g.fillStyle = COL.acc; rr(g, 1130, 13, 96, 24, 5); g.fill();
    g.fillStyle = COL.ink; g.fillText('AVAILABLE', 1138, 31);
    g.fillStyle = COL.ink; rr(g, 56, 60, 40, 40, 10); g.fill();
    g.fillStyle = COL.acc; g.font = `600 18px ${FONT_D}`; g.fillText('G', 69, 87);
    g.fillStyle = COL.ink; g.font = `600 22px ${FONT_D}`; g.fillText('Gogul', 110, 88);
    g.font = `500 18px ${FONT_B}`;
    ['About', 'Performance', 'Work', 'Experience', 'Specs'].forEach((t, i) => g.fillText(t, 600 + i * 104, 87));
    g.fillStyle = COL.ink; rr(g, 1110, 62, 130, 40, 10); g.fill();
    g.fillStyle = COL.paper; g.fillText('Hire Gogul →', 1126, 88);
    g.fillStyle = COL.ink; rr(g, 56, 160, 54, 26, 5); g.fill();
    g.fillStyle = COL.acc; g.font = `500 15px ${FONT_M}`; g.fillText('NEW', 68, 178);
    g.fillStyle = '#565A52'; g.fillText('INTRODUCING', 124, 178);
    g.fillStyle = COL.ink; g.font = `500 230px ${FONT_D}`; g.fillText('Gogul.', 44, 410);
    g.font = `500 40px ${FONT_D}`;
    g.fillText('AI on top. Solid software', 56, 500);
    g.fillText('underneath. Shipped with a test report.', 56, 548);
    g.fillStyle = COL.acc; rr(g, 56, 600, 180, 60, 10); g.fill();
    g.strokeStyle = COL.ink; g.lineWidth = 2; g.stroke();
    g.fillStyle = COL.ink; g.font = `600 20px ${FONT_B}`; g.fillText('Hire Gogul →', 80, 637);
    g.strokeStyle = 'rgba(17,19,15,0.3)'; rr(g, 252, 600, 170, 60, 10); g.stroke();
    g.fillText('See the work', 274, 637);
    // Fake report card peeking at the bottom
    g.fillStyle = '#ffffff'; rr(g, 160, 710, 960, 160, 16); g.fill();
    g.strokeStyle = 'rgba(17,19,15,0.12)'; g.stroke();
    g.fillStyle = '#16a34a'; rr(g, 200, 750, 200, 12, 6); g.fill();
    g.fillStyle = '#E5E7EB'; rr(g, 420, 750, 640, 12, 6); g.fill();
    // Click hint
    g.fillStyle = COL.ink; rr(g, 900, 300, 320, 64, 32); g.fill();
    g.fillStyle = COL.acc; g.font = `600 22px ${FONT_B}`; g.fillText('Click to open  ↗', 950, 340);
  });
}

function posterTexture() {
  return canvasTex(1024, 1440, (g, w, h) => {
    g.fillStyle = COL.dark; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(244,245,240,0.07)';
    for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 24) { g.beginPath(); g.arc(x, y, 1.4, 0, Math.PI * 2); g.fill(); }
    const pad = 64;
    let y = 96;
    g.fillStyle = COL.acc; g.font = `500 24px ${FONT_M}`; g.fillText('GOGUL · OFF THE CLOCK', pad, y);
    y += 96;
    g.fillStyle = COL.paper; g.font = `600 92px ${FONT_D}`;
    y = wrapText(g, 'Life outside the IDE.', pad, y, w - pad * 2, 92);
    y += 18;
    const section = (label) => {
      g.fillStyle = COL.acc; g.fillRect(pad, y - 16, 14, 14);
      g.fillStyle = COL.muted; g.font = `500 22px ${FONT_M}`; g.fillText(label.toUpperCase(), pad + 26, y);
      g.fillStyle = 'rgba(244,245,240,0.18)'; g.fillRect(pad, y + 18, w - pad * 2, 2);
      y += 66;
    };
    section('Volunteering');
    CONTENT.volunteering.forEach(([name, sub]) => {
      g.fillStyle = COL.paper; g.font = `600 32px ${FONT_B}`; g.fillText(name, pad, y);
      g.fillStyle = COL.soft; g.font = `400 24px ${FONT_B}`; g.fillText(sub, pad, y + 36);
      y += 88;
    });
    y += 8;
    section('Hobbies');
    let x = pad;
    g.font = `500 28px ${FONT_B}`;
    CONTENT.hobbies.forEach((hb) => {
      const tw = g.measureText(hb).width + 40;
      if (x + tw > w - pad) { x = pad; y += 66; }
      g.strokeStyle = COL.acc; g.lineWidth = 2; rr(g, x, y - 36, tw, 52, 26); g.stroke();
      g.fillStyle = COL.paper; g.fillText(hb, x + 20, y);
      x += tw + 14;
    });
    y += 80;
    section('On my YouTube');
    CONTENT.youtube.forEach(([label, names]) => {
      g.fillStyle = COL.acc; g.font = `500 20px ${FONT_M}`; g.fillText(label.toUpperCase(), pad, y);
      g.fillStyle = COL.paper; g.font = `500 34px ${FONT_D}`;
      y = wrapText(g, names.join('  ·  '), pad, y + 44, w - pad * 2, 42);
      y += 22;
    });
    // Footer band
    const bh = 120;
    g.fillStyle = COL.acc; g.fillRect(0, h - bh, w, bh);
    g.fillStyle = COL.ink; g.font = `600 34px ${FONT_D}`;
    g.fillText('Animals & climate sustainability', pad, h - bh + 54);
    g.font = `400 24px ${FONT_B}`;
    g.fillText('matter to me. Be kind to both.', pad, h - bh + 92);
    // Leaf icon
    g.save(); g.translate(w - pad - 40, h - bh / 2); g.rotate(-0.6);
    g.fillStyle = COL.ink; g.beginPath(); g.ellipse(0, 0, 22, 40, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = COL.acc; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 46); g.stroke();
    g.restore();
  });
}

const TV_TILES = [['#3b1f6e', '#e04f8a'], ['#0f2c3d', '#2fb7c9'], ['#1e3a1a', '#9ccf4a'], ['#4a2a0e', '#f2a541'], ['#2a1b3d', '#7c6cf2']];
function drawTV(g, w, h, idx, p) {
  g.fillStyle = '#0b0c0a'; g.fillRect(0, 0, w, h);
  const [c1, c2] = TV_TILES[idx % TV_TILES.length];
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, c1); grd.addColorStop(1, c2);
  g.fillStyle = grd; rr(g, 32, 56, w - 64, 300, 18); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)'; rr(g, 32, 56, w - 64, 300, 18); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `500 18px ${FONT_M}`; g.fillText('TONIGHT ON GOGUL’S TV', 64, 100);
  g.fillStyle = '#ffffff'; g.font = `600 64px ${FONT_D}`; g.fillText(CONTENT.tv[idx % CONTENT.tv.length], 64, 190);
  g.font = `400 22px ${FONT_B}`; g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('Movies and series are how I wind down.', 64, 232);
  g.fillStyle = '#ffffff'; rr(g, 64, 270, 150, 50, 10); g.fill();
  g.fillStyle = '#111'; g.font = `600 20px ${FONT_B}`; g.fillText('▶  Play', 96, 302);
  g.fillStyle = 'rgba(255,255,255,0.3)'; rr(g, 64, 336, w - 192, 6, 3); g.fill();
  g.fillStyle = COL.acc; rr(g, 64, 336, (w - 192) * p, 6, 3); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = `500 16px ${FONT_M}`; g.fillText('UP NEXT', 32, 396);
  const tw = (w - 64 - 4 * 16) / 5;
  for (let i = 0; i < 5; i++) {
    const [a, b] = TV_TILES[(idx + i + 1) % TV_TILES.length];
    const gx = 32 + i * (tw + 16);
    const gg = g.createLinearGradient(gx, 410, gx + tw, 540);
    gg.addColorStop(0, a); gg.addColorStop(1, b);
    g.fillStyle = gg; rr(g, gx, 412, tw, 132, 12); g.fill();
    g.fillStyle = '#fff'; g.font = `600 17px ${FONT_B}`;
    wrapText(g, CONTENT.tv[(idx + i + 1) % CONTENT.tv.length], gx + 12, 512, tw - 24, 20);
  }
}

function faceTexture() {
  return canvasTex(1024, 280, (g, w, h) => {
    g.fillStyle = '#d6a06c'; g.fillRect(0, 0, w, h);
    const cx = 512;
    // beard
    g.fillStyle = '#2a1d17';
    g.beginPath();
    g.moveTo(386, 112);
    g.quadraticCurveTo(378, 258, cx, 278);
    g.quadraticCurveTo(646, 258, 638, 112);
    g.quadraticCurveTo(630, 176, 590, 182);
    g.quadraticCurveTo(cx, 166, 434, 182);
    g.quadraticCurveTo(394, 176, 386, 112);
    g.fill();
    // brows
    g.strokeStyle = '#1b1411'; g.lineCap = 'round'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(446, 76); g.quadraticCurveTo(468, 64, 490, 74); g.stroke();
    g.beginPath(); g.moveTo(534, 74); g.quadraticCurveTo(556, 64, 578, 76); g.stroke();
    // eyes
    g.fillStyle = '#111';
    g.beginPath(); g.ellipse(468, 112, 12, 16, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(556, 112, 12, 16, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(472, 106, 4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(560, 106, 4, 0, Math.PI * 2); g.fill();
    // smile
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(474, 196); g.quadraticCurveTo(cx, 238, 550, 196); g.closePath(); g.fill();
    g.strokeStyle = '#1b1411'; g.lineWidth = 5; g.stroke();
    // moustache
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(466, 192); g.quadraticCurveTo(cx, 168, 558, 192); g.stroke();
  });
}

function hoodieTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#464b45'; g.fillRect(0, 0, w, h);
    const camo = (x0, x1, base, blobs) => {
      g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip();
      g.fillStyle = base; g.fillRect(x0, 0, x1 - x0, h);
      blobs.forEach(([col, n]) => {
        g.fillStyle = col;
        for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(rand(x0, x1), rand(0, h), rand(18, 46), rand(12, 30), rand(0, 3), 0, Math.PI * 2); g.fill(); }
      });
      g.restore();
    };
    camo(0, 150, '#3f8a3c', [['#2d5e2b', 9], ['#6c7a3a', 6], ['#d9772b', 3]]);
    camo(362, 512, '#d9772b', [['#3f8a3c', 8], ['#2d5e2b', 5], ['#7a5a33', 4]]);
    // hood neckline
    g.fillStyle = '#383c37';
    g.beginPath(); g.moveTo(150, 0); g.lineTo(256, 120); g.lineTo(362, 0); g.closePath(); g.fill();
    g.strokeStyle = '#2a2d29'; g.lineWidth = 6; g.stroke();
    // drawstrings
    g.strokeStyle = '#e8e8e2'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(232, 80); g.quadraticCurveTo(224, 160, 230, 230); g.stroke();
    g.beginPath(); g.moveTo(280, 80); g.quadraticCurveTo(288, 160, 282, 230); g.stroke();
    // pocket
    g.save();
    g.beginPath(); g.moveTo(150, 470); g.lineTo(170, 320); g.lineTo(342, 320); g.lineTo(362, 470); g.closePath(); g.clip();
    g.fillStyle = '#6b6a3a'; g.fillRect(140, 310, 240, 170);
    [['#7a5a33', 6], ['#3f8a3c', 5], ['#2d5e2b', 4]].forEach(([c, n]) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(rand(160, 350), rand(330, 460), rand(18, 34), rand(10, 22), rand(0, 3), 0, Math.PI * 2); g.fill(); } });
    g.restore();
    g.strokeStyle = '#2a2d29'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(150, 470); g.lineTo(170, 320); g.lineTo(342, 320); g.lineTo(362, 470); g.stroke();
    // hem
    g.fillStyle = '#30332f'; g.fillRect(0, 486, w, 26);
  });
}

/* ================================================================
   The room
   ================================================================ */
const room = new THREE.Group();
scene.add(room);
const W = 6, D = 5, H = 2.7;   // room x: -3..3, z: -2.5..2.5

// Base slab and floor
put(room, Box(W + 0.3, 0.32, D + 0.3, M('#1c2019')), 0, -0.18, 0);
put(room, Box(W + 0.31, 0.02, D + 0.31, M(COL.acc, { emissive: COL.acc, emissiveIntensity: 0.25 })), 0, -0.33, 0);
const floor = put(room, Box(W, 0.06, D, M('#ffffff', { map: floorTexture(), roughness: 0.62 })), 0, -0.03, 0);
floor.receiveShadow = true;

// Walls (cutaway diorama: back and left only)
const wallMat = M('#ebe6dc', { roughness: 0.92 });
const walls = [
  put(room, Box(W + 0.12, H, 0.12, wallMat), 0, H / 2, -D / 2 - 0.06),
  put(room, Box(0.12, H, D, wallMat), -W / 2 - 0.06, H / 2, 0),
];
const skirt = M('#d8d1c4');
put(room, Box(W, 0.1, 0.03, skirt), 0, 0.05, -D / 2 + 0.015);
put(room, Box(0.03, 0.1, D, skirt), -W / 2 + 0.015, 0.05, 0);
// Wall top trims
put(room, Box(W + 0.12, 0.04, 0.16, M('#d3ccbe')), 0, H, -D / 2 - 0.06);
put(room, Box(0.16, 0.04, D, M('#d3ccbe')), -W / 2 - 0.06, H, 0);

// Window on left wall above the bed (a night sky fades in over the day sky)
let nightSkyMat;
{
  const win = new THREE.Group();
  put(win, Box(0.02, 1.0, 1.3, new THREE.MeshBasicMaterial({ map: skyTexture(), toneMapped: false })), 0, 0, 0);
  nightSkyMat = new THREE.MeshBasicMaterial({ map: nightSkyTexture(), toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const nightSky = put(win, new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), nightSkyMat), 0.012, 0, 0);
  nightSky.rotation.y = Math.PI / 2;
  const fm = M('#f4f1ea');
  put(win, Box(0.06, 0.06, 1.42, fm), 0.02, 0.53, 0);
  put(win, Box(0.06, 0.06, 1.42, fm), 0.02, -0.53, 0);
  put(win, Box(0.06, 1.12, 0.06, fm), 0.02, 0, 0.68);
  put(win, Box(0.06, 1.12, 0.06, fm), 0.02, 0, -0.68);
  put(win, Box(0.04, 1.0, 0.04, fm), 0.02, 0, 0);
  put(win, Box(0.18, 0.04, 1.5, fm), 0.07, -0.58, 0);
  win.position.set(-W / 2 + 0.01, 1.65, 1.25);
  room.add(win);
}

// Rug
{
  const rug = put(room, Cyl(1.15, 1.15, 0.012, M('#ffffff', { map: rugTexture(), roughness: 1 }), 64), 0.1, 0.006, 0.35);
  rug.receiveShadow = true;
}

// Desk
const desk = new THREE.Group();
desk.position.set(-1.4, 0, -2.1);
room.add(desk);
{
  const wood = M('#b98a5a', { roughness: 0.6 });
  const metal = M('#2b2e29', { roughness: 0.5, metalness: 0.4 });
  put(desk, RBox(1.5, 0.05, 0.7, 0.012, wood), 0, 0.74, 0);
  [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]].forEach(([x, z]) => put(desk, Box(0.04, 0.72, 0.04, metal), x, 0.36, z));
  put(desk, RBox(0.4, 0.5, 0.6, 0.02, M('#e9e4da')), 0.48, 0.45, 0);
  put(desk, Box(0.3, 0.012, 0.012, metal), 0.48, 0.55, 0.305);
  put(desk, Box(0.3, 0.012, 0.012, metal), 0.48, 0.35, 0.305);
}

// Monitor (the computer)
const computer = new THREE.Group();
desk.add(computer);
const SCREEN_W = 0.92, SCREEN_H = 0.575;
let screenMesh;
{
  const black = M('#1a1c19', { roughness: 0.4, metalness: 0.3 });
  put(computer, RBox(0.3, 0.02, 0.2, 0.008, black), 0, 0.775, -0.12);
  put(computer, Cyl(0.025, 0.03, 0.34, black), 0, 0.95, -0.16);
  put(computer, RBox(SCREEN_W + 0.05, SCREEN_H + 0.055, 0.035, 0.012, black), 0, 1.2, -0.13);
  const screenMat = new THREE.MeshBasicMaterial({ map: monitorTexture(), toneMapped: false });
  screenMesh = put(computer, new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), screenMat), 0, 1.2, -0.11);
  // keyboard and mouse
  put(computer, RBox(0.46, 0.02, 0.15, 0.006, M('#2b2e29')), -0.02, 0.775, 0.17);
  put(computer, RBox(0.43, 0.006, 0.12, 0.002, M('#3d4139')), -0.02, 0.787, 0.17);
  put(computer, RBox(0.06, 0.03, 0.1, 0.015, M('#2b2e29')), 0.32, 0.78, 0.18);
}
register(computer, { key: 'computer', title: 'Computer', sub: 'Open my portfolio', kind: 'focus' });

// Phone (placeholder for memes later)
const phone = new THREE.Group();
desk.add(phone);
{
  put(phone, RBox(0.08, 0.012, 0.155, 0.006, M('#111311', { roughness: 0.35, metalness: 0.4 })), 0, 0.772, 0);
  const ph = put(phone, new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), M('#0d1a14', { roughness: 0.2, emissive: '#0b1f17', emissiveIntensity: 0.6 })), 0, 0.779, 0);
  ph.rotation.x = -Math.PI / 2;
  phone.position.set(0.5, 0, 0.12);
  phone.rotation.y = -0.3;
}
register(phone, { key: 'phone', title: 'Phone', sub: 'Memes live here. Coming soon.', kind: 'hobby' });

// Mug on the desk
{
  const mug = put(desk, Cyl(0.04, 0.036, 0.09, M('#f4f5f0')), -0.55, 0.81, 0.18);
  mug.castShadow = true;
  const handle = put(desk, new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), M('#f4f5f0')), -0.505, 0.81, 0.18);
  handle.rotation.y = Math.PI / 2;
}

// Desk lamp: click it to switch between day and night
const lamp = new THREE.Group();
desk.add(lamp);
let lampLight, lampShade;
{
  const lampM = M('#2b2e29', { roughness: 0.4, metalness: 0.5 });
  put(lamp, Cyl(0.07, 0.08, 0.02, lampM), 0.62, 0.775, -0.2);
  Tube(V(0.62, 0.78, -0.2), V(0.56, 1.18, -0.24), 0.01, lampM, lamp);
  Tube(V(0.56, 1.18, -0.24), V(0.42, 1.24, -0.1), 0.01, lampM, lamp);
  lampShade = put(lamp, new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 24, 1, true), M(COL.acc, { side: THREE.DoubleSide, emissive: '#3a4a10', emissiveIntensity: 0.3 })), 0.4, 1.2, -0.08);
  lampShade.rotation.set(0.4, 0, -0.5);
  const bulb = put(lamp, Sph(0.025, new THREE.MeshBasicMaterial({ color: '#fff3c4' })), 0.39, 1.16, -0.07);
  lampLight = new THREE.PointLight('#ffd9a0', 2.2, 3.2, 1.6);
  lampLight.position.copy(bulb.position).add(V(0, -0.02, 0.02));
  lamp.add(lampLight);
}
register(lamp, { key: 'lamp', title: 'Desk lamp', sub: 'Click to switch between day and night', kind: 'toggle' });

// Globe (sustainability)
const globe = new THREE.Group();
desk.add(globe);
let earth;
{
  const gm = M('#2b2e29', { metalness: 0.5, roughness: 0.4 });
  put(globe, Cyl(0.06, 0.07, 0.02, gm), 0, 0.775, 0);
  put(globe, Cyl(0.008, 0.008, 0.08, gm), 0, 0.82, 0);
  earth = put(globe, Sph(0.1, M('#ffffff', { map: earthTexture(), roughness: 0.55 }), 32, 20), 0, 0.96, 0);
  earth.rotation.z = 0.41;
  const ring = put(globe, new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.005, 8, 40, Math.PI * 1.2), gm), 0, 0.96, 0);
  ring.rotation.set(0, Math.PI / 2, 0.41 - Math.PI * 0.6);
  globe.position.set(-0.6, 0, -0.18);
}
register(globe, { key: 'globe', title: 'Globe', sub: 'Climate and sustainability matter to me', kind: 'hobby' });

// Chair, pushed aside
{
  const chair = new THREE.Group();
  const cm = M('#2f342b', { roughness: 0.7 });
  const cushion = M('#3e8a3a', { roughness: 0.9 });
  put(chair, RBox(0.5, 0.08, 0.48, 0.03, cushion), 0, 0.48, 0);
  put(chair, RBox(0.48, 0.55, 0.07, 0.03, cushion), 0, 0.8, 0.24);
  put(chair, Cyl(0.03, 0.03, 0.36, cm), 0, 0.27, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = Tube(V(0, 0.08, 0), V(Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28), 0.018, cm, chair);
    leg.castShadow = true;
    put(chair, Sph(0.03, cm, 10, 8), Math.cos(a) * 0.28, 0.03, Math.sin(a) * 0.28);
  }
  chair.position.set(-2.05, 0, -1.4);
  chair.rotation.y = 2.5;
  room.add(chair);
}

// Wall shelf above desk with trailing plants
{
  const sh = M('#b98a5a', { roughness: 0.6 });
  put(room, Box(1.0, 0.035, 0.22, sh), -1.4, 1.95, -D / 2 + 0.11);
  const pot = M('#e7e2d6');
  const leaf = M('#3f8a3c', { roughness: 0.85 });
  [[-1.75, 0.09], [-1.2, 0.07]].forEach(([x, r]) => {
    put(room, Cyl(r, r * 0.8, r * 1.4, pot), x, 1.97 + r * 0.7, -D / 2 + 0.11);
    for (let i = 0; i < 6; i++) put(room, Sph(r * 0.7, leaf, 10, 8), x + rand(-r, r), 2.0 + r * 1.4 + rand(0, r), -D / 2 + 0.11 + rand(-r, r) * 0.5);
  });
  for (let i = 0; i < 9; i++) put(room, Sph(0.035, leaf, 8, 6), -1.75 + Math.sin(i) * 0.04, 1.95 - i * 0.06, -D / 2 + 0.2);
  // small books on the shelf
  ['#d9772b', '#2f6db3', '#f4f5f0'].forEach((c, i) => put(room, Box(0.04, 0.2 - i * 0.02, 0.15, M(c)), -1.0 + i * 0.045, 2.07 - i * 0.01, -D / 2 + 0.11));
}

// String lights along back wall
const fairy = [];
{
  const wireMat = M('#333');
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = -2.9 + t * 5.8;
    const y = 2.55 - Math.sin(t * Math.PI * 3) ** 2 * 0.14;
    pts.push(V(x, y, -D / 2 + 0.03));
  }
  for (let i = 0; i < pts.length - 1; i++) Tube(pts[i], pts[i + 1], 0.003, wireMat, room);
  pts.forEach((p, i) => {
    if (i % 2) return;
    const m = new THREE.MeshBasicMaterial({ color: i % 4 ? '#ffd9a0' : COL.acc, toneMapped: false });
    const b = put(room, Sph(0.022, m, 8, 6), p.x, p.y - 0.03, p.z + 0.01);
    fairy.push(b);
  });
}

// Bookshelf on the left wall
const shelf = new THREE.Group();
shelf.position.set(-W / 2 + 0.2, 0, -1.0);
room.add(shelf);
{
  const wood = M('#8a6440', { roughness: 0.7 });
  const sw = 0.36, sd = 1.0, sh = 1.7;
  put(shelf, Box(sw, 0.03, sd, wood), 0, sh, 0);
  put(shelf, Box(sw, sh, 0.03, wood), 0, sh / 2, sd / 2);
  put(shelf, Box(sw, sh, 0.03, wood), 0, sh / 2, -sd / 2);
  put(shelf, Box(0.02, sh, sd, wood), -sw / 2 + 0.01, sh / 2, 0);
  const levels = [0.04, 0.45, 0.86, 1.27];
  levels.forEach((y) => put(shelf, Box(sw, 0.025, sd - 0.03, wood), 0, y, 0));
  const palette = ['#d9772b', '#2f6db3', '#3f8a3c', '#e9e4da', '#b8461e', '#11130F', COL.acc, '#7c6cf2', '#f2a541'];
  levels.forEach((y, li) => {
    let z = -sd / 2 + 0.05;
    while (z < sd / 2 - 0.12) {
      const th = rand(0.03, 0.06), bh = rand(0.24, 0.34);
      if (Math.random() < 0.12 && li > 0) { z += 0.08; continue; }
      const b = put(shelf, Box(rand(0.2, 0.26), bh, th, M(palette[(Math.random() * palette.length) | 0])), 0.02, y + 0.0125 + bh / 2, z + th / 2);
      if (Math.random() < 0.1) b.rotation.x = 0.15;
      z += th + 0.004;
    }
  });
}
register(shelf, { key: 'books', title: 'Bookshelf', sub: 'Always learning something new', kind: 'hobby' });

// Bed with a cat on it
const bed = new THREE.Group();
bed.position.set(-W / 2 + 0.58, 0, 1.35);
room.add(bed);
{
  const frame = M('#8a6440', { roughness: 0.7 });
  put(bed, RBox(1.1, 0.28, 2.05, 0.03, frame), 0, 0.2, 0);
  put(bed, RBox(1.04, 0.2, 1.98, 0.08, M('#f4f1ea')), 0, 0.43, 0);
  put(bed, RBox(1.12, 0.9, 0.08, 0.03, frame), 0, 0.5, -1.04);
  put(bed, RBox(1.08, 0.08, 1.3, 0.04, M('#2f6db3', { roughness: 0.95 })), 0, 0.555, 0.34);
  put(bed, RBox(1.09, 0.06, 0.25, 0.03, M('#f4f5f0', { roughness: 0.95 })), 0, 0.565, -0.25);
  const pillow = put(bed, RBox(0.7, 0.12, 0.34, 0.06, M('#f4f5f0', { roughness: 0.95 })), 0, 0.58, -0.78);
  pillow.rotation.x = -0.15;
  put(bed, RBox(0.3, 0.1, 0.3, 0.05, M(COL.acc, { roughness: 0.95 })), 0.25, 0.6, -0.62).rotation.y = 0.4;
}
register(bed, { key: 'bed', title: 'Bed', sub: 'Rest is part of the build', kind: 'hobby' });

const cat = new THREE.Group();
{
  const fur = M('#8d8a85', { roughness: 1 });
  const body = put(cat, Sph(0.16, fur), 0, 0.1, 0); body.scale.set(1.25, 0.6, 1);
  const head = put(cat, Sph(0.075, fur), 0.17, 0.12, 0.06);
  [[-0.035], [0.035]].forEach(([z]) => {
    const ear = put(cat, new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 4), fur), 0.18, 0.19, 0.06 + z);
    ear.rotation.z = -0.2;
  });
  const tail = put(cat, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20, Math.PI * 1.1), fur), -0.02, 0.06, 0.02);
  tail.rotation.x = Math.PI / 2;
  put(cat, Sph(0.008, M('#111')), 0.235, 0.13, 0.04);
  put(cat, Sph(0.008, M('#111')), 0.235, 0.13, 0.085);
  cat.userData.body = body;
  cat.position.set(-W / 2 + 0.55, 0.59, 1.8);
  cat.rotation.y = 0.6;
  room.add(cat);
}
register(cat, { key: 'cat', title: 'Cat', sub: 'Napping in power-saving mode', kind: 'hobby' });

// TV wall
const tv = new THREE.Group();
tv.position.set(1.6, 0, -D / 2);
room.add(tv);
let tvTex, tvLight;
const TV_W = 1.24, TV_H = 0.7;
let tvScreen;
{
  put(tv, RBox(1.6, 0.42, 0.42, 0.02, M('#2f342b', { roughness: 0.6 })), 0, 0.21, 0.24);
  put(tv, Box(1.5, 0.01, 0.01, M('#b98a5a')), 0, 0.3, 0.452);
  put(tv, RBox(0.7, 0.06, 0.08, 0.02, M('#1a1c19')), 0, 0.45, 0.24);
  // controller
  put(tv, RBox(0.13, 0.03, 0.08, 0.015, M('#f4f5f0')), 0.55, 0.435, 0.3).rotation.y = 0.3;
  put(tv, RBox(TV_W + 0.04, TV_H + 0.04, 0.05, 0.01, M('#111311', { roughness: 0.3, metalness: 0.4 })), 0, 1.35, 0.06);
  tvTex = canvasTex(1024, 576, (g, w, h) => drawTV(g, w, h, 0, 0));
  tvScreen = put(tv, new THREE.Mesh(new THREE.PlaneGeometry(TV_W, TV_H), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })), 0, 1.35, 0.087);
  tvLight = new THREE.PointLight('#7c6cf2', 1.6, 3.2, 1.8);
  tvLight.position.set(0, 1.3, 0.5);
  tv.add(tvLight);
  // small plant on the cabinet
  put(tv, Cyl(0.06, 0.05, 0.1, M('#e7e2d6')), -0.6, 0.47, 0.24);
  for (let i = 0; i < 5; i++) put(tv, Sph(0.05, M('#3f8a3c'), 10, 8), -0.6 + rand(-0.04, 0.04), 0.57 + rand(0, 0.06), 0.24 + rand(-0.03, 0.03));
}
register(tv, { key: 'tv', title: 'TV', sub: 'I love movies and series', kind: 'focus' });

// Beanbag facing the TV
{
  const bb = put(room, Sph(0.45, M('#d9772b', { roughness: 1 }), 32, 20), 1.6, 0.26, -0.85);
  bb.scale.set(1, 0.62, 1);
  const back = put(room, Sph(0.32, M('#d9772b', { roughness: 1 }), 24, 16), 1.6, 0.5, -0.6);
  back.scale.set(1.1, 0.9, 0.6);
}

// Poster on the back wall
const poster = new THREE.Group();
poster.position.set(0.12, 1.55, -D / 2 + 0.01);
room.add(poster);
const POSTER_W = 0.84, POSTER_H = 1.18;
let posterMesh;
{
  put(poster, RBox(POSTER_W + 0.06, POSTER_H + 0.06, 0.03, 0.008, M('#11130F', { roughness: 0.5 })), 0, 0, 0.015);
  posterMesh = put(poster, new THREE.Mesh(new THREE.PlaneGeometry(POSTER_W, POSTER_H), new THREE.MeshBasicMaterial({ map: null, toneMapped: false })), 0, 0, 0.032);
}
register(poster, { key: 'poster', title: 'Poster', sub: 'Volunteering, hobbies and my YouTube', kind: 'focus' });

// Big plant in the corner
const plant = new THREE.Group();
plant.position.set(2.6, 0, -2.1);
room.add(plant);
{
  put(plant, Cyl(0.2, 0.16, 0.42, M('#e7e2d6')), 0, 0.21, 0);
  put(plant, Cyl(0.19, 0.19, 0.02, M('#4a3526')), 0, 0.42, 0);
  const leaf = M('#3f8a3c', { roughness: 0.8 });
  const leaf2 = M('#2d5e2b', { roughness: 0.8 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const l = put(plant, Sph(0.16, i % 2 ? leaf : leaf2, 12, 8), Math.cos(a) * 0.18, 0.9 + rand(-0.2, 0.35), Math.sin(a) * 0.18);
    l.scale.set(0.5, 1.4, 0.18);
    l.rotation.set(rand(-0.4, 0.4), -a, Math.cos(a) * 0.5);
    Tube(V(0, 0.42, 0), l.position, 0.008, leaf2, plant);
  }
}
register(plant, { key: 'plant', title: 'Plants', sub: 'A little green, every day', kind: 'hobby' });

// Bicycle
const bike = new THREE.Group();
room.add(bike);
{
  const frameM = M('#1f8a8a', { roughness: 0.35, metalness: 0.5 });
  const tyre = M('#151515', { roughness: 0.9 });
  const steel = M('#b9bdb5', { roughness: 0.3, metalness: 0.8 });
  const rear = V(-0.52, 0.34, 0), front = V(0.52, 0.34, 0), bb = V(-0.05, 0.3, 0);
  const seatTop = V(-0.17, 0.82, 0), headTop = V(0.36, 0.86, 0), headBot = V(0.4, 0.68, 0);
  [rear, front].forEach((c) => {
    put(bike, new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 10, 40), tyre), c.x, c.y, c.z);
    put(bike, new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.008, 6, 40), steel), c.x, c.y, c.z);
    const hub = put(bike, Cyl(0.025, 0.025, 0.06, steel, 12), c.x, c.y, c.z); hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      Tube(c, V(c.x + Math.cos(a) * 0.28, c.y + Math.sin(a) * 0.28, (i % 2 ? 0.015 : -0.015)), 0.002, steel, bike);
    }
  });
  [[bb, seatTop], [seatTop, headTop], [bb, headBot], [headBot, headTop]].forEach(([a, b]) => Tube(a, b, 0.022, frameM, bike));
  [-0.03, 0.03].forEach((z) => {
    Tube(V(bb.x, bb.y, z), V(rear.x, rear.y, z), 0.012, frameM, bike);
    Tube(V(seatTop.x, seatTop.y, z), V(rear.x, rear.y, z), 0.011, frameM, bike);
    Tube(V(headBot.x, headBot.y, z), V(front.x, front.y, z), 0.013, frameM, bike);
  });
  Tube(seatTop, V(-0.2, 0.92, 0), 0.012, steel, bike);
  put(bike, RBox(0.24, 0.04, 0.1, 0.02, M('#151515')), -0.21, 0.94, 0);
  Tube(headTop, V(0.32, 0.97, 0), 0.014, steel, bike);
  const bar = put(bike, Cyl(0.012, 0.012, 0.46, steel), 0.32, 0.97, 0); bar.rotation.x = Math.PI / 2;
  [-0.2, 0.2].forEach((z) => { const gr = put(bike, Cyl(0.017, 0.017, 0.08, M('#151515')), 0.32, 0.97, z); gr.rotation.x = Math.PI / 2; });
  put(bike, new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 24), steel), bb.x, bb.y, 0.04);
  put(bike, Box(0.08, 0.015, 0.05, M('#151515')), bb.x + 0.1, bb.y - 0.08, 0.1);
  put(bike, Box(0.08, 0.015, 0.05, M('#151515')), bb.x - 0.1, bb.y + 0.08, -0.1);
  Tube(V(-0.12, 0.3, 0.03), V(-0.2, 0.0, 0.16), 0.008, steel, bike);
  bike.position.set(2.35, 0, 1.15);
  bike.rotation.set(-0.06, Math.PI / 2 + 0.15, 0);
}
register(bike, { key: 'bike', title: 'Bicycle', sub: 'Cycling is one of my hobbies', kind: 'hobby' });

// Running shoes on a mat
const shoes = new THREE.Group();
room.add(shoes);
{
  put(shoes, RBox(0.6, 0.012, 0.42, 0.006, M('#3a4033', { roughness: 1 })), 0, 0.006, 0);
  const makeShoe = (x, z, rot) => {
    const s = new THREE.Group();
    put(s, RBox(0.12, 0.035, 0.29, 0.016, M('#f4f5f0', { roughness: 0.6 })), 0, 0.03, 0);
    put(s, RBox(0.11, 0.08, 0.24, 0.035, M('#ff6a3d', { roughness: 0.55 })), 0, 0.085, -0.02);
    put(s, RBox(0.1, 0.05, 0.08, 0.022, M('#ff6a3d', { roughness: 0.55 })), 0, 0.07, 0.11);
    put(s, RBox(0.115, 0.04, 0.05, 0.015, M(COL.acc)), 0, 0.075, -0.12);
    put(s, Box(0.12, 0.012, 0.15, M('#11130F')), 0, 0.045, -0.02);
    for (let i = 0; i < 3; i++) put(s, Box(0.07, 0.008, 0.012, M('#f4f5f0')), 0, 0.128, 0.02 + i * -0.035).rotation.x = -0.3;
    s.position.set(x, 0.012, z);
    s.rotation.y = rot;
    shoes.add(s);
  };
  makeShoe(-0.09, 0, 0.12);
  makeShoe(0.1, 0.03, -0.08);
  shoes.position.set(1.6, 0, 2.1);
  shoes.rotation.y = -0.5;
}
register(shoes, { key: 'shoes', title: 'Running shoes', sub: 'I like to run', kind: 'hobby' });

// A small plant near the bed foot
{
  put(room, Cyl(0.13, 0.1, 0.3, M('#3a4033')), -1.55, 0.15, 2.2);
  for (let i = 0; i < 7; i++) {
    const l = put(room, Sph(0.1, M('#3f8a3c', { roughness: 0.85 }), 10, 8), -1.55 + rand(-0.08, 0.08), 0.45 + rand(0, 0.25), 2.2 + rand(-0.08, 0.08));
    l.scale.set(0.6, 1.3, 0.6);
  }
}

/* ================================================================
   Minifigure (me)
   ================================================================ */
function buildFigure() {
  const root = new THREE.Group();
  const skin = M('#d6a06c', { roughness: 0.45 });
  const navy = M('#232838', { roughness: 0.55 });
  const grey = M('#464b45', { roughness: 0.6 });
  const green = M('#3f8a3c', { roughness: 0.6 });
  const orange = M('#d9772b', { roughness: 0.6 });
  const hair = M('#161616', { roughness: 0.5 });
  const shoe = M('#262626', { roughness: 0.6 });
  const white = M('#f2f2ee', { roughness: 0.5 });

  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.72, 0);
    put(pivot, RBox(0.25, 0.6, 0.3, 0.02, navy), 0, -0.31, 0);
    put(pivot, RBox(0.26, 0.1, 0.34, 0.03, shoe), 0, -0.66, 0.02);
    put(pivot, Box(0.27, 0.022, 0.35, white), 0, -0.7, 0.02);
    root.add(pivot);
    return pivot;
  };
  const legL = makeLeg(0.13), legR = makeLeg(-0.13);
  put(root, RBox(0.54, 0.12, 0.3, 0.02, navy), 0, 0.77, 0);

  // Torso: tapered box with hoodie print on the front
  const tg = new THREE.BoxGeometry(0.56, 0.55, 0.3);
  const pos = tg.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setX(i, pos.getX(i) * 0.78);
  tg.computeVertexNormals();
  const front = new THREE.MeshStandardMaterial({ map: hoodieTexture(), roughness: 0.65 });
  const torso = new THREE.Mesh(tg, [grey, grey, grey, grey, front, grey]);
  put(root, torso, 0, 1.105, 0);
  const hood = put(root, new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 10, 24), grey), 0, 1.39, -0.04);
  hood.rotation.x = Math.PI / 2;

  const makeArm = (side, sleeve, cuff) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 1.3, 0);
    put(pivot, Cyl(0.075, 0.068, 0.42, sleeve, 16), side * 0.02, -0.2, 0);
    put(pivot, Cyl(0.07, 0.07, 0.06, cuff, 16), side * 0.03, -0.39, 0);
    const hand = new THREE.Group();
    hand.position.set(side * 0.035, -0.47, 0.02);
    put(hand, Cyl(0.035, 0.035, 0.05, skin, 12), 0, 0.03, 0);
    const c = put(hand, new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.024, 10, 18, Math.PI * 1.45), skin), 0, -0.03, 0.01);
    c.rotation.set(0, Math.PI / 2, Math.PI * 0.78);
    pivot.add(hand);
    pivot.rotation.z = side * 0.08;
    root.add(pivot);
    return pivot;
  };
  const armL = makeArm(1, green, orange);
  const armR = makeArm(-1, grey, green);

  put(root, Cyl(0.08, 0.08, 0.06, skin), 0, 1.41, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.42, 0);
  root.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture(), roughness: 0.45 });
  const headMesh = put(head, new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 40), [faceMat, skin, skin]), 0, 0.17, 0);
  headMesh.rotation.y = Math.PI;
  // earbuds
  put(head, Sph(0.03, white, 12, 8), 0.19, 0.16, 0.03);
  put(head, Sph(0.03, white, 12, 8), -0.19, 0.16, 0.03);
  // wavy hair
  const cap = put(head, Sph(0.205, hair, 28, 16), 0, 0.33, -0.015); cap.scale.set(1, 0.55, 1);
  const back = put(head, Sph(0.19, hair, 24, 16), 0, 0.22, -0.07); back.scale.set(1.04, 0.85, 0.82);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const frontness = Math.cos(a);
    const curl = put(head, Sph(0.085 + Math.random() * 0.02, hair, 12, 10), Math.sin(a) * 0.16, 0.36 + Math.max(0, frontness) * 0.05, Math.cos(a) * 0.15);
    curl.scale.set(1, 0.8, 1);
  }
  put(head, Sph(0.1, hair, 14, 10), 0.04, 0.43, 0.06);
  put(head, Sph(0.08, hair, 14, 10), -0.08, 0.42, 0.02);

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, legL, legR, armL, armR, head };
}

const fig = buildFigure();
fig.root.position.set(0.2, 0, 0.7);
fig.root.scale.setScalar(0.78);
room.add(fig.root);
register(fig.root, { key: 'me', title: 'Gogul', sub: 'That’s me. Say hi!', kind: 'me' });
Object.assign(fig, { heading: Math.PI / 4, want: Math.PI / 4, state: 'idle', timer: 1.5, target: null, face: null, phase: 0, amp: 0, wave: 0, onArrive: null, look: null });

/* ================================================================
   Dog and red panda
   ================================================================ */
function buildDog() {
  const root = new THREE.Group();
  const fur = M('#c98b3f', { roughness: 0.95 });
  const light = M('#ecc58c', { roughness: 0.95 });
  const dark = M('#6b4220', { roughness: 0.95 });
  const black = M('#111');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.3, 8, 16), fur);
  body.rotation.x = Math.PI / 2;
  put(root, body, 0, 0.34, 0);
  const chest = put(root, Sph(0.1, light, 14, 10), 0, 0.33, 0.17); chest.scale.set(1, 1.1, 0.8);
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.25); root.add(head);
  put(head, Sph(0.11, fur, 18, 14), 0, 0, 0);
  put(head, RBox(0.1, 0.08, 0.12, 0.035, light), 0, -0.03, 0.1);
  put(head, Sph(0.022, black, 10, 8), 0, -0.005, 0.165);
  put(head, Sph(0.014, black, 8, 6), 0.045, 0.03, 0.09);
  put(head, Sph(0.014, black, 8, 6), -0.045, 0.03, 0.09);
  [-1, 1].forEach((s) => { const e = put(head, RBox(0.04, 0.12, 0.07, 0.018, dark), s * 0.1, -0.01, -0.01); e.rotation.z = s * 0.25; });
  const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.26); root.add(tail);
  const tm = put(tail, Cyl(0.02, 0.012, 0.2, fur, 8), 0, 0.09, -0.03); tm.rotation.x = -0.5;
  const legs = [];
  [[-0.07, 0.14], [0.07, 0.14], [-0.07, -0.14], [0.07, -0.14]].forEach(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.27, z); root.add(p);
    put(p, Cyl(0.035, 0.03, 0.25, fur, 10), 0, -0.13, 0);
    put(p, Sph(0.035, light, 10, 8), 0, -0.25, 0.01);
    legs.push(p);
  });
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, head, tail, legs, heading: 0, phase: 0, amp: 0, hop: 0 };
}
const dog = buildDog();
dog.root.position.set(-0.5, 0, 1.4);
room.add(dog.root);
register(dog.root, { key: 'dog', title: 'Dog', sub: 'My shadow. Animals make every room better.', kind: 'animal' });

function buildPanda() {
  const root = new THREE.Group();
  const rust = M('#b8461e', { roughness: 0.95 });
  const dark = M('#2a1a14', { roughness: 0.95 });
  const white = M('#f4efe6', { roughness: 0.95 });
  const tan = M('#d9894f', { roughness: 0.95 });
  const body = put(root, Sph(0.12, rust, 18, 14), 0, 0.12, 0); body.scale.set(0.9, 1.1, 0.85);
  const belly = put(root, Sph(0.1, dark, 14, 10), 0.02, 0.1, 0); belly.scale.set(0.8, 1, 0.75);
  const head = new THREE.Group(); head.position.set(0.06, 0.29, 0); root.add(head);
  put(head, Sph(0.1, rust, 18, 14), 0, 0, 0);
  [-1, 1].forEach((s) => {
    put(head, Sph(0.035, white, 10, 8), 0.07, -0.02, s * 0.045);
    put(head, Sph(0.018, white, 8, 6), 0.075, 0.05, s * 0.04);
    put(head, Sph(0.013, dark, 8, 6), 0.095, 0.02, s * 0.035);
    const ear = put(head, new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 8), white), -0.01, 0.1, s * 0.07);
    ear.rotation.x = s * 0.4;
  });
  put(head, Sph(0.016, dark, 8, 6), 0.105, -0.025, 0);
  [-1, 1].forEach((s) => put(root, Cyl(0.03, 0.03, 0.12, dark, 8), 0.06, 0.04, s * 0.06));
  // ringed tail hanging over the shelf edge
  const tail = new THREE.Group(); tail.position.set(0.02, 0.05, 0); root.add(tail);
  let parent = tail;
  const segs = [];
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Group();
    seg.position.set(i === 0 ? 0.09 : 0, i === 0 ? 0 : -0.055, 0);
    put(seg, Sph(0.045 - i * 0.002, i % 2 ? tan : rust, 10, 8), 0, -0.03, 0).scale.set(1, 1.3, 1);
    parent.add(seg); parent = seg; segs.push(seg);
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, head, segs };
}
const panda = buildPanda();
panda.root.position.set(-W / 2 + 0.3, 1.715, -1.05);
room.add(panda.root);
register(panda.root, { key: 'panda', title: 'Red panda', sub: 'Endangered in the wild. Protect their forests.', kind: 'animal' });

room.traverse((o) => {
  if (o.isMesh && o.userData.shadow !== false) {
    if (o.castShadow !== true && o.geometry && o.geometry.type !== 'PlaneGeometry') o.castShadow = true;
    o.receiveShadow = true;
  }
});
// Walls receive shadows but don't block the "sunlight" coming through the window
walls.forEach((w) => { w.castShadow = false; });

/* ================================================================
   Lights
   ================================================================ */
const hemi = new THREE.HemisphereLight('#fff4e6', '#3a3d4a', 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffd2a1', 2.4);
sun.position.set(-6, 6.5, 3.5);
sun.castShadow = true;
sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);
const fill = new THREE.DirectionalLight('#dfe8ff', 0.7);
fill.position.set(6, 5, 7);
scene.add(fill);
// Warm wash from the string lights; off during the day, glows at night
const nightGlow = new THREE.PointLight('#ffcf8a', 0, 6, 1.6);
nightGlow.position.set(-0.2, 2.3, -2.0);
scene.add(nightGlow);

/* ================================================================
   Behaviour: where the figure stands for each thing
   ================================================================ */
const WALK = { minX: -0.9, maxX: 1.1, minZ: -1.15, maxZ: 1.9 };
const STAND = {
  computer: [V(-0.75, 0, -1.0), V(-1.4, 0, -2.1)],
  // Steps back behind the camera so he never blocks the poster close-up, whatever the screen shape
  poster: [V(0.55, 0, 0.85), V(0.12, 0, -2.5)],
  tv: [V(0.95, 0, -0.55), V(1.6, 0, -2.4)],
  bike: [V(1.05, 0, 1.15), V(2.35, 0, 1.15)],
  shoes: [V(1.05, 0, 1.85), V(1.6, 0, 2.1)],
  books: [V(-0.9, 0, -0.7), V(-2.8, 0, -1.0)],
  panda: [V(-0.9, 0, -0.95), V(-2.7, 1.7, -1.05)],
  bed: [V(-0.9, 0, 1.2), V(-2.4, 0, 1.3)],
  cat: [V(-0.9, 0, 1.6), V(-2.45, 0, 1.8)],
  phone: [V(-0.6, 0, -1.05), V(-0.9, 0, -1.98)],
  globe: [V(-0.9, 0, -1.1), V(-2.0, 0, -2.28)],
  plant: [V(1.05, 0, -1.1), V(2.6, 0, -2.1)],
};
const LINES = {
  bike: ['Cycling is my reset button.', 'Weekend rides, any distance.'],
  shoes: ['Morning runs keep my brain debugged.', 'Running: the cheapest way to think clearly.'],
  books: ['Always reading up on something.'],
  bed: ['Sleep: the most underrated optimisation.'],
  cat: ['Shh, she’s in power-saving mode.'],
  phone: ['That’s where the memes live. Coming soon!'],
  globe: ['One planet. Let’s look after it.'],
  plant: ['Plants are low-maintenance teammates.'],
  panda: ['Red pandas are endangered. Protect their forests!'],
  dog: ['Who’s a good dog?'],
  me: ['Hi, I’m Gogul! Click my computer to see my work.', 'Welcome to my room. Click around!', 'AI on top, solid software underneath.'],
};
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
function clampWalk(v) {
  v.x = THREE.MathUtils.clamp(v.x, WALK.minX, WALK.maxX);
  v.z = THREE.MathUtils.clamp(v.z, WALK.minZ, WALK.maxZ);
  return v;
}
function walkTo(point, face, onArrive) {
  fig.target = clampWalk(point.clone());
  fig.face = face ? face.clone() : null;
  fig.state = 'walk';
  fig.onArrive = onArrive || null;
}
function wander() {
  const r = Math.random();
  if (r < 0.15) { fig.wave = 2.2; fig.timer = rand(3, 5); return; }
  if (r < 0.5) {
    const keys = Object.keys(STAND).filter((k) => !['computer', 'poster', 'tv'].includes(k) || mode === 'room');
    const [p, f] = STAND[pick(keys)];
    walkTo(p, f);
  } else {
    walkTo(V(rand(WALK.minX, WALK.maxX), 0, rand(WALK.minZ, WALK.maxZ)), null);
  }
}

function updateFigure(dt, t) {
  const p = fig.root.position;
  if (fig.state === 'walk') {
    const to = V(fig.target.x - p.x, 0, fig.target.z - p.z);
    const dist = to.length();
    if (dist < 0.03) {
      fig.state = 'idle';
      fig.timer = rand(3, 7);
      if (fig.face) fig.want = Math.atan2(fig.face.x - p.x, fig.face.z - p.z);
      const cb = fig.onArrive; fig.onArrive = null; if (cb) cb();
    } else {
      to.normalize();
      p.x += to.x * Math.min(dist, 0.95 * dt);
      p.z += to.z * Math.min(dist, 0.95 * dt);
      fig.want = Math.atan2(to.x, to.z);
      fig.phase += dt * 8.5;
    }
  } else {
    fig.timer -= dt;
    if (fig.timer <= 0 && mode !== 'intro') wander();
  }
  fig.amp += ((fig.state === 'walk' ? 1 : 0) - fig.amp) * (1 - Math.exp(-dt * 8));
  fig.heading = lerpAngle(fig.heading, fig.want, 1 - Math.exp(-dt * 8));
  fig.root.rotation.y = fig.heading;
  const s = Math.sin(fig.phase);
  fig.legL.rotation.x = s * 0.6 * fig.amp;
  fig.legR.rotation.x = -s * 0.6 * fig.amp;
  fig.armR.rotation.x = s * 0.45 * fig.amp;
  p.y = Math.abs(s) * 0.025 * fig.amp;
  if (fig.wave > 0) {
    fig.wave -= dt;
    fig.armL.rotation.z += (2.55 + Math.sin(t * 11) * 0.28 - fig.armL.rotation.z) * (1 - Math.exp(-dt * 10));
    fig.armL.rotation.x += (0 - fig.armL.rotation.x) * (1 - Math.exp(-dt * 10));
  } else {
    fig.armL.rotation.z += (0.08 - fig.armL.rotation.z) * (1 - Math.exp(-dt * 8));
    fig.armL.rotation.x = -s * 0.45 * fig.amp;
  }
  // Head turns towards what you hover
  let yaw = 0;
  if (fig.look && fig.state !== 'walk') {
    const lp = new THREE.Vector3();
    fig.look.getWorldPosition(lp);
    const a = Math.atan2(lp.x - p.x, lp.z - p.z);
    yaw = THREE.MathUtils.clamp(lerpAngle(0, a - fig.heading, 1), -0.9, 0.9);
  } else if (fig.state !== 'walk') {
    yaw = Math.sin(t * 0.6) * 0.25;
  }
  fig.head.rotation.y += (yaw - fig.head.rotation.y) * (1 - Math.exp(-dt * 6));
}

function updateDog(dt, t) {
  const p = dog.root.position;
  const fp = fig.root.position;
  const behind = V(fp.x - Math.sin(fig.heading) * 0.75 + 0.35, 0, fp.z - Math.cos(fig.heading) * 0.75 + 0.2);
  clampWalk(behind);
  const to = V(behind.x - p.x, 0, behind.z - p.z);
  const dist = to.length();
  const moving = dist > 0.35;
  if (moving) {
    to.normalize();
    const sp = Math.min(dist, (dist > 1.2 ? 1.5 : 1.0) * dt);
    p.x += to.x * sp; p.z += to.z * sp;
    dog.heading = lerpAngle(dog.heading, Math.atan2(to.x, to.z), 1 - Math.exp(-dt * 7));
    dog.phase += dt * 13;
  } else {
    const a = Math.atan2(fp.x - p.x, fp.z - p.z);
    dog.heading = lerpAngle(dog.heading, a, 1 - Math.exp(-dt * 3));
  }
  // keep a little distance from me
  const away = V(p.x - fp.x, 0, p.z - fp.z);
  if (away.length() < 0.45) { away.normalize(); p.x += away.x * dt * 1.2; p.z += away.z * dt * 1.2; }
  clampWalk(p);
  dog.amp += ((moving ? 1 : 0) - dog.amp) * (1 - Math.exp(-dt * 8));
  dog.root.rotation.y = dog.heading;
  const s = Math.sin(dog.phase);
  dog.legs[0].rotation.x = s * 0.7 * dog.amp;
  dog.legs[3].rotation.x = s * 0.7 * dog.amp;
  dog.legs[1].rotation.x = -s * 0.7 * dog.amp;
  dog.legs[2].rotation.x = -s * 0.7 * dog.amp;
  const happy = fig.wave > 0 || dog.hop > 0 ? 22 : 9;
  dog.tail.rotation.y = Math.sin(t * happy) * 0.6;
  dog.head.rotation.x = Math.sin(t * 1.3) * 0.08;
  if (dog.hop > 0) { dog.hop -= dt; p.y = Math.abs(Math.sin(dog.hop * 9)) * 0.12; } else p.y = Math.abs(s) * 0.02 * dog.amp;
}

function updateAnimals(dt, t) {
  panda.head.rotation.y = Math.sin(t * 0.5) * 0.5;
  panda.head.rotation.z = Math.sin(t * 0.9) * 0.08;
  panda.segs.forEach((sg, i) => { sg.rotation.z = Math.sin(t * 1.4 - i * 0.5) * 0.12 + (i === 0 ? -0.3 : 0.08); });
  const b = cat.userData.body;
  const br = 1 + Math.sin(t * 1.8) * 0.03;
  b.scale.set(1.25 * br, 0.6 * br, 1 * br);
  earth.rotation.y += dt * 0.3;
}

/* ================================================================
   Camera views
   ================================================================ */
const ROOM_TARGET = V(0, 0.9, 0);
function roomPose() {
  const portrait = camera.aspect < 1;
  const dir = V(5.2, 4.2, 6.0).normalize();
  const dist = portrait ? 13 : camera.aspect < 1.4 ? 10 : 8.7;
  return { pos: ROOM_TARGET.clone().addScaledVector(dir, dist), target: ROOM_TARGET.clone() };
}
const FOCUS = {
  computer: { mesh: () => screenMesh, w: SCREEN_W, h: SCREEN_H, margin: 0.92, caption: null },
  poster: { mesh: () => posterMesh, w: POSTER_W, h: POSTER_H, margin: 0.92, caption: ['Poster', 'Volunteering, hobbies and the YouTube channels I watch: documentaries, tech and memes.'] },
  tv: { mesh: () => tvScreen, w: TV_W, h: TV_H, margin: 0.85, caption: ['Movies & series', 'How I wind down after a day of building.'] },
};
function planeView(f) {
  const m = f.mesh();
  m.updateWorldMatrix(true, false);
  const center = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
  const normal = V(0, 0, 1).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion()));
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const tanH = tanV * camera.aspect;
  // Keep the object clear of the HUD: reserve space at the top and bottom of the viewport
  const vh = window.innerHeight;
  const top = f.caption ? 76 : 64;
  const bottom = f.caption ? (window.innerWidth < 720 ? 230 : 170) : 16;
  const usable = Math.max(0.35, (vh - top - bottom) / vh);
  const d = Math.max(f.w / 2 / (tanH * f.margin), f.h / 2 / (tanV * usable * f.margin));
  const shift = ((bottom - top) / 2 / vh) * 2 * d * tanV;
  const target = center.clone().add(V(0, -shift, 0));
  return { pos: target.clone().addScaledVector(normal, d), target };
}

let tween = null;
function tweenCamera(toPos, toTarget, dur, onDone, lift = 0.35) {
  controls.enabled = false;
  tween = { t: 0, dur: REDUCED ? 0.01 : dur, fromPos: camera.position.clone(), fromT: controls.target.clone(), toPos, toT: toTarget, onDone, lift };
}
function stepTween(dt) {
  if (!tween) return false;
  tween.t += dt;
  const k = Math.min(1, tween.t / tween.dur);
  const e = ease(k);
  camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
  camera.position.y += Math.sin(Math.PI * k) * tween.lift;
  controls.target.lerpVectors(tween.fromT, tween.toT, e);
  camera.lookAt(controls.target);
  if (k >= 1) { const cb = tween.onDone; tween = null; if (cb) cb(); }
  return true;
}

/* ================================================================
   Modes and UI
   ================================================================ */
let mode = 'intro';
let saved = null;
const $ = (id) => document.getElementById(id);
const tip = $('tip'), bubble = $('bubble'), caption = $('caption'), screenEl = $('screen'), screenHost = $('screenHost');
let iframe = null;

function setDock() {
  document.querySelectorAll('.dock [data-go]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.go === mode || (mode === 'room' && b.dataset.go === 'room'))));
  document.body.classList.toggle('focused', mode !== 'room' && mode !== 'intro');
  document.body.classList.toggle('computer', mode === 'computer');
  const f = FOCUS[mode];
  if (f && f.caption) {
    $('capKicker').textContent = f.caption[0];
    $('capText').textContent = f.caption[1];
    caption.hidden = false;
  } else caption.hidden = true;
}

function focus(name) {
  if (tween || mode === 'intro' || mode === name) return;
  if (mode === 'computer') closeScreen();
  if (mode === 'room') saved = { pos: camera.position.clone(), target: controls.target.clone() };
  mode = name;
  hideTip();
  hideBubble();
  setDock();
  setHash(name);
  const [p, f] = STAND[name];
  walkTo(p, f);
  const v = planeView(FOCUS[name]);
  tweenCamera(v.pos, v.target, 1.4, () => { if (name === 'computer') openScreen(); });
}

function backToRoom() {
  if (tween || mode === 'intro') return;
  if (mode === 'room') {
    const r = roomPose();
    tweenCamera(r.pos, r.target, 1.0, () => { controls.enabled = true; }, 0.1);
    return;
  }
  const wasComputer = mode === 'computer';
  closeScreen();
  mode = 'room';
  setDock();
  setHash('');
  // Keyboard users land back on the button that opened the computer
  if (wasComputer) {
    const b = document.querySelector('.dock [data-go="computer"]');
    if (b) b.focus({ preventScroll: true });
  }
  const r = saved || roomPose();
  tweenCamera(r.pos, r.target, 1.3, () => { controls.enabled = true; });
}

// Shareable links: index.html#computer, #poster or #tv open straight onto that view
function setHash(name) {
  try { history.replaceState(null, '', location.pathname + location.search + (name ? '#' + name : '')); } catch (e) { /* ignore */ }
}
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (FOCUS[h]) focus(h); else if (!h) backToRoom();
});

function ensureIframe() {
  if (iframe) return;
  iframe = document.createElement('iframe');
  iframe.src = CONTENT.portfolioUrl;
  iframe.title = 'Gogul’s portfolio';
  iframe.loading = 'eager';
  iframe.addEventListener('load', hookIframeKeys);
  screenHost.appendChild(iframe);
}
function openScreen() {
  ensureIframe();
  layoutScreen();
  screenEl.classList.add('on');
  screenEl.setAttribute('aria-hidden', 'false');
  setTimeout(() => { try { iframe.focus(); } catch (e) { /* ignore */ } }, 400);
}
function closeScreen() {
  screenEl.classList.remove('on');
  screenEl.setAttribute('aria-hidden', 'true');
}
function layoutScreen() {
  if (!iframe) return;
  const full = window.innerWidth < 760;
  screenEl.classList.toggle('full', full);
  if (full) return;
  screenMesh.updateWorldMatrix(true, false);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V(x * SCREEN_W / 2, y * SCREEN_H / 2, 0).applyMatrix4(screenMesh.matrixWorld).project(camera));
  const xs = corners.map((c) => (c.x * 0.5 + 0.5) * window.innerWidth);
  const ys = corners.map((c) => (-c.y * 0.5 + 0.5) * window.innerHeight);
  const left = Math.min(...xs), top = Math.min(...ys);
  const w = Math.max(...xs) - left, h = Math.max(...ys) - top;
  Object.assign(screenHost.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
  const inner = 1280;
  iframe.style.width = inner + 'px';
  iframe.style.height = inner * (h / w) + 'px';
  iframe.style.transform = `scale(${w / inner})`;
}

function showTip(info, x, y) {
  tip.querySelector('strong').textContent = info.title;
  tip.querySelector('span').textContent = info.sub;
  const tw = tip.offsetWidth || 200;
  const nx = Math.min(x + 16, window.innerWidth - tw - 12);
  tip.style.transform = '';
  tip.style.left = nx + 'px';
  tip.style.top = Math.max(12, y + 18) + 'px';
  tip.classList.add('on');
}
function hideTip() { tip.classList.remove('on'); }

let bubbleAnchor = null, bubbleOffset = 0, bubbleTimer = 0;
function say(text, anchor, offset, secs = 3.2) {
  bubble.textContent = text;
  bubbleAnchor = anchor; bubbleOffset = offset; bubbleTimer = secs;
  bubble.classList.add('on');
}
function hideBubble() { bubble.classList.remove('on'); bubbleTimer = 0; bubbleAnchor = null; }
function updateBubble(dt) {
  if (!bubbleAnchor) return;
  bubbleTimer -= dt;
  if (bubbleTimer <= 0) { hideBubble(); return; }
  const p = new THREE.Vector3();
  bubbleAnchor.getWorldPosition(p);
  p.y += bubbleOffset;
  p.project(camera);
  if (p.z > 1) { bubble.style.opacity = '0'; return; }
  bubble.style.opacity = '';
  bubble.style.left = (p.x * 0.5 + 0.5) * window.innerWidth + 'px';
  bubble.style.top = (-p.y * 0.5 + 0.5) * window.innerHeight + 'px';
}

/* ================================================================
   Pointer picking
   ================================================================ */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let pointer = { x: 0, y: 0, in: false, moved: false };
let hovered = null;
let down = null;

function hitTest() {
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(room.children, true);
  for (const h of hits) {
    if (!h.object.visible) continue;
    return h.object.userData.root || null;
  }
  return null;
}
canvas.addEventListener('pointermove', (e) => {
  pointer = { x: e.clientX, y: e.clientY, in: true, moved: true };
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
});
canvas.addEventListener('pointerleave', () => { pointer.in = false; setHover(null); });
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, e.pointerType]; });
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
  const type = down[2];
  down = null;
  if (moved > 6 || tween || mode === 'intro' || mode === 'computer') return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  const root = hitTest();
  if (type !== 'mouse' && root) showTip(root.userData.info, e.clientX, e.clientY);
  activate(root);
});

function setHover(root) {
  if (hovered === root) return;
  setHighlight(hovered, false);
  hovered = root;
  setHighlight(hovered, true);
  canvas.style.cursor = root ? 'pointer' : '';
  fig.look = root && root !== fig.root ? root : null;
  if (!root) hideTip();
}

function activate(root) {
  if (!root) return;
  const info = root.userData.info;
  if (info.kind === 'focus') { focus(info.key); return; }
  if (info.kind === 'toggle') { toggleNight(); return; }
  if (info.key === 'me') {
    fig.wave = 2.6;
    fig.want = Math.atan2(camera.position.x - fig.root.position.x, camera.position.z - fig.root.position.z);
    fig.state = 'idle'; fig.timer = 4;
    say(pick(LINES.me), fig.root, 1.65);
    return;
  }
  if (info.key === 'dog') {
    dog.hop = 1.2;
    say('Woof!', dog.root, 0.75, 1.6);
    const dp = dog.root.position;
    walkTo(V(dp.x + 0.5, 0, dp.z + 0.3), dp.clone(), () => say(pick(LINES.dog), fig.root, 1.65));
    return;
  }
  const st = STAND[info.key];
  if (!st) return;
  if (mode !== 'room') backToRoom();
  walkTo(st[0], st[1], () => {
    const lines = LINES[info.key];
    if (lines) say(pick(lines), fig.root, 1.65);
  });
}

document.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => {
  e.preventDefault();
  const go = el.dataset.go;
  if (go === 'room') backToRoom(); else focus(go);
}));
$('exitComputer').addEventListener('click', backToRoom);
$('nightToggle').addEventListener('click', () => toggleNight());
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') backToRoom();
  else if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !e.altKey && mode !== 'intro') toggleNight();
});

// Esc inside the portfolio iframe (same origin) also exits
function hookIframeKeys() {
  try {
    iframe.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape') backToRoom(); });
  } catch (err) { /* cross-origin: ignore */ }
}

/* ================================================================
   Resize
   ================================================================ */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (FOCUS[mode] && !tween) {
    const v = planeView(FOCUS[mode]);
    camera.position.copy(v.pos);
    controls.target.copy(v.target);
    camera.lookAt(v.target);
  }
  if (mode === 'computer') layoutScreen();
}
window.addEventListener('resize', onResize);

/* ================================================================
   Day and night (follows the visitor's local time; lamp, button or N toggles)
   ================================================================ */
const lerp = THREE.MathUtils.lerp;
const SKY = {
  hemiSky: [new THREE.Color('#fff4e6'), new THREE.Color('#8ea2e6')],
  hemiGround: [new THREE.Color('#3a3d4a'), new THREE.Color('#141826')],
  sun: [new THREE.Color('#ffd2a1'), new THREE.Color('#9db4ff')],
};
let night = 0, nightTarget = 0;
function applyNight(n) {
  hemi.intensity = lerp(1.1, 0.22, n);
  hemi.color.lerpColors(SKY.hemiSky[0], SKY.hemiSky[1], n);
  hemi.groundColor.lerpColors(SKY.hemiGround[0], SKY.hemiGround[1], n);
  sun.intensity = lerp(2.4, 0.45, n);
  sun.color.lerpColors(SKY.sun[0], SKY.sun[1], n);
  fill.intensity = lerp(0.7, 0.06, n);
  lampLight.intensity = lerp(2.2, 5.5, n);
  lampShade.material.emissiveIntensity = lerp(0.3, 1.4, n);
  nightGlow.intensity = lerp(0, 2.6, n);
  nightSkyMat.opacity = n;
  renderer.toneMappingExposure = lerp(1.05, 1.0, n);
}
function setNight(on, instant = false) {
  nightTarget = on ? 1 : 0;
  if (instant || REDUCED) { night = nightTarget; applyNight(night); }
  document.body.classList.toggle('night', on);
  const btn = $('nightToggle');
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', on ? 'Switch to day' : 'Switch to night');
  btn.title = on ? 'Switch to day (N)' : 'Switch to night (N)';
}
function toggleNight() {
  const on = nightTarget < 0.5;
  setNight(on);
  if (mode === 'room') say(on ? 'Night mode. Perfect time for a movie.' : 'Good morning! Lights up.', fig.root, 1.65, 2.6);
}
function initialNight() {
  const q = new URLSearchParams(location.search);
  if (q.has('night')) return q.get('night') !== '0';
  if (q.has('day')) return false;
  const h = new Date().getHours();
  return h >= 19 || h < 6;
}

/* ================================================================
   Hotspot labels over the things you can open
   ================================================================ */
const hotspotsEl = $('hotspots');
function anchorAt(parent, x, y, z) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const HOTSPOTS = [
  { key: 'computer', anchor: anchorAt(computer, 0, 1.58, -0.13) },
  { key: 'poster', anchor: anchorAt(poster, 0, 0.66, 0.05) },
  { key: 'tv', anchor: anchorAt(tv, 0, 1.76, 0.1) },
].map((h) => ({ ...h, el: hotspotsEl.querySelector(`[data-go="${h.key}"]`) }));
const hsPos = new THREE.Vector3();
function updateHotspots() {
  const show = mode === 'room' && !tween;
  hotspotsEl.classList.toggle('on', show);
  if (!show) return;
  for (const h of HOTSPOTS) {
    h.anchor.getWorldPosition(hsPos).project(camera);
    const off = hsPos.z > 1 || Math.abs(hsPos.x) > 1.05 || Math.abs(hsPos.y) > 1.05;
    h.el.style.visibility = off ? 'hidden' : '';
    h.el.style.left = ((hsPos.x * 0.5 + 0.5) * window.innerWidth).toFixed(1) + 'px';
    h.el.style.top = ((-hsPos.y * 0.5 + 0.5) * window.innerHeight).toFixed(1) + 'px';
  }
}

/* ================================================================
   Loop
   ================================================================ */
const clock = new THREE.Clock();
let tvIdx = 0, tvClock = 0, tvDrawClock = 0, frame = 0;
const tvColors = TV_TILES.map(([, b]) => new THREE.Color(b));

function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  // While the portfolio covers the monitor, the room behind barely changes: render it rarely to save battery
  const covered = mode === 'computer' && !tween && screenEl.classList.contains('on');

  if (night !== nightTarget) {
    night += (nightTarget - night) * (1 - Math.exp(-dt * 3));
    if (Math.abs(nightTarget - night) < 0.002) night = nightTarget;
    applyNight(night);
  }

  if (!stepTween(dt)) {
    if (controls.enabled) {
      controls.update();
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -2.5, 2.5);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 2);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -2, 2);
    }
  }

  updateFigure(dt, t);
  updateDog(dt, t);
  updateAnimals(dt, t);
  updateBubble(dt);

  // TV content
  tvClock += dt; tvDrawClock += dt;
  if (tvClock > 4) { tvClock = 0; tvIdx++; }
  if (tvDrawClock > 0.1 && !covered) {
    tvDrawClock = 0;
    drawTV(tvTex.userData.g, 1024, 576, tvIdx, tvClock / 4);
    tvTex.needsUpdate = true;
  }
  tvLight.color.lerp(tvColors[tvIdx % tvColors.length], 1 - Math.exp(-dt * 2));
  tvLight.intensity = (1.4 + Math.sin(t * 7) * 0.08) * (1 + night * 1.1);
  fairy.forEach((f, i) => { f.scale.setScalar(0.85 + Math.sin(t * 2 + i) * 0.15); });

  // Hover
  if (pointer.moved && pointer.in && !tween && mode !== 'computer' && mode !== 'intro') {
    pointer.moved = false;
    const root = hitTest();
    setHover(root);
    if (root) showTip(root.userData.info, pointer.x, pointer.y);
  }
  if (mode === 'computer' && !tween) layoutScreen();
  updateHotspots();

  if (!covered || frame % 20 === 0) renderer.render(scene, camera);
  frame++;
  requestAnimationFrame(loop);
}

/* ================================================================
   Start
   ================================================================ */
async function start() {
  const fonts = [`600 40px ${FONT_D}`, `500 40px ${FONT_D}`, `500 20px ${FONT_M}`, `400 20px ${FONT_B}`, `600 20px ${FONT_B}`];
  try {
    await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);
  } catch (e) { /* fonts are optional */ }
  // Redraw text textures now that fonts are ready
  screenMesh.material.map = monitorTexture();
  posterMesh.material.map = posterTexture();
  posterMesh.material.needsUpdate = true;
  screenMesh.material.needsUpdate = true;

  const r = roomPose();
  camera.position.copy(r.pos).add(V(4, 5, 6));
  controls.target.copy(r.target);
  camera.lookAt(r.target);
  setNight(initialNight(), true);
  setDock();
  requestAnimationFrame(loop);

  setTimeout(() => {
    $('loader').classList.add('done');
    tweenCamera(r.pos, r.target, 2.2, () => {
      mode = 'room';
      controls.enabled = true;
      setDock();
      const deep = location.hash.slice(1);
      if (FOCUS[deep]) {
        // Opened from a shared link such as index.html#poster
        setTimeout(() => focus(deep), 250);
      } else {
        fig.wave = 2.4;
        say(night > 0.5 ? 'Hi, I’m Gogul! Working late? Click around my room.' : 'Hi, I’m Gogul! Click around my room.', fig.root, 1.65, 4);
      }
      // Load the portfolio quietly so the computer opens instantly
      setTimeout(ensureIframe, FOCUS[deep] ? 0 : 1200);
    }, 0);
  }, 350);
}
start();
