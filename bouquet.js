// A bouquet where every petal is "I love you".
// One flower per language. Everything is driven by frame(t): no clocks, so it films exactly.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { LANGUAGES } from "./languages.js";

const W = 1080, H = 1200, SECONDS = 20;
const FIRST = 1.6, LAST = 13.6;                    // when the first and last flowers open
const N = LANGUAGES.length;
const FONT = '"Cardo", "Crimson Text", "FreeSerif", "Noto Sans CJK JP", serif';

const ease = (t, a, b) => { const k = Math.min(Math.max((t - a) / (b - a), 0), 1); return k * k * (3 - 2 * k); };
const rand = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- the stage ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector("#film"), antialias: true,
  preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07040b);
scene.fog = new THREE.Fog(0x07040b, 7, 14);
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 50);
scene.add(new THREE.AmbientLight(0xffe0e8, 0.9));
const key = new THREE.DirectionalLight(0xfff0e6, 1.25);
key.position.set(2, 4, 5);
scene.add(key);
const warm = new THREE.PointLight(0xffb27a, 30, 12);
warm.position.set(2.5, 2.5, 4);
scene.add(warm);
const cool = new THREE.PointLight(0x7a8cff, 14, 12);
cool.position.set(-3, 1, -2);
scene.add(cool);

const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.5, 0.93);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- words into textures ----------
function wordTexture(text, color, { w = 1024, h = 128, glow = 18, size = 84 } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  let px = size;
  g.font = `600 ${px}px ${FONT}`;
  while (g.measureText(text).width > w * 0.86 && px > 20) g.font = `600 ${--px}px ${FONT}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.shadowColor = color; g.shadowBlur = glow;
  g.fillStyle = color;
  g.fillText(text, w * 0.1, h / 2);
  g.shadowBlur = 0; g.fillStyle = "#fff8f4";
  g.globalAlpha = 0.55; g.fillText(text, w * 0.1, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function petalTexture(text, color, ink) {
  const w = 1024, h = 320;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.beginPath();                                   // a petal, base on the left
  g.moveTo(0, h / 2);
  g.bezierCurveTo(w * 0.25, -h * 0.05, w * 0.95, h * 0.02, w, h / 2);
  g.bezierCurveTo(w * 0.95, h * 0.98, w * 0.25, h * 1.05, 0, h / 2);
  const grad = g.createLinearGradient(0, 0, w, 0);
  const base = new THREE.Color(color);
  grad.addColorStop(0, "#" + base.clone().multiplyScalar(0.45).getHexString());
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, "#" + base.clone().lerp(new THREE.Color("#fff6f0"), 0.45).getHexString());
  g.fillStyle = grad; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 14; i++) {                   // veins
    g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, h / 2);
    g.quadraticCurveTo(w * 0.5, h / 2 + (i - 7) * 14, w, h / 2 + (i - 7) * 26); g.stroke();
  }
  g.restore();
  let px = 96;
  g.font = `600 ${px}px ${FONT}`;
  while (g.measureText(text).width > w * 0.7 && px > 24) g.font = `600 ${--px}px ${FONT}`;
  g.textBaseline = "middle";
  g.fillStyle = ink;
  g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 4;
  g.fillText(text, w * 0.2, h / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function paperTexture() {                          // kraft paper, written all over
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 1024;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#e9d6bd"); grad.addColorStop(1, "#c9ab88");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 9000; i++) {                // fibres
    g.fillStyle = `rgba(90,60,30,${0.04 * rand(i, 1)})`;
    g.fillRect(rand(i, 2) * 2048, rand(i, 3) * 1024, 1 + 6 * rand(i, 4), 1);
  }
  g.fillStyle = "rgba(120,40,50,0.38)";
  g.textBaseline = "middle";
  for (let row = 0; row < 22; row++) {
    let x = -200 * rand(row, 5);
    while (x < 2048) {
      const [, phrase] = LANGUAGES[Math.floor(rand(row, x) * N)];
      g.font = `30px ${FONT}`;
      g.fillText(phrase, x, 30 + row * 46);
      x += g.measureText(phrase).width + 40;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------- one flower: petals made of a phrase ----------
const PALETTE = [["#d90429", "#fff0f3"], ["#ff4d6d", "#fff0f3"], ["#ff8fab", "#590d22"], ["#ffc2d1", "#800f2f"],
  ["#fff1e6", "#9d0208"], ["#ffd6a5", "#7f2704"], ["#cdb4db", "#3c096c"], ["#e5383b", "#fff0f3"], ["#f4acb7", "#5c0a1f"]];

function petalGeometry(length, width, cup) {      // a strip bent upward like a petal
  const geo = new THREE.PlaneGeometry(length, width, 16, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + length / 2;              // 0 at the centre, `length` at the tip
    const s = x / length;
    p.setX(i, x);
    p.setY(i, p.getY(i) * (1 + 0.15 * Math.sin(Math.PI * s)));
    p.setZ(i, cup * s * s * length);
  }
  geo.computeVertexNormals();
  return geo;
}

const flowers = [];
const heads = new THREE.Group();
scene.add(heads);
const TIE = new THREE.Vector3(0, -0.85, 0);

LANGUAGES.forEach(([lang, phrase], i) => {
  const [color, ink] = PALETTE[Math.floor(rand(i, 9) * PALETTE.length)];
  const tex = petalTexture(phrase, color, ink);
  // a dome of flower heads (Fibonacci spiral on a cap)
  const k = (i + 0.5) / N, phi = i * 2.39996;
  const polar = Math.acos(1 - k * 0.62) * 1.05;
  const dir = new THREE.Vector3(Math.sin(polar) * Math.cos(phi), Math.cos(polar), Math.sin(polar) * Math.sin(phi));
  const pos = dir.clone().multiplyScalar(1.8 + 0.15 * rand(i, 2)).add(new THREE.Vector3(0, 0.4, 0));
  const flower = new THREE.Group();
  flower.position.copy(pos);
  flower.lookAt(pos.clone().add(dir.clone().add(new THREE.Vector3(0, 0.6, 0.35)).normalize()));
  const kind = rand(i, 3) > 0.5 ? "cup" : "star";
  const petals = kind === "cup" ? 7 : 9;
  const size = 0.4 + 0.12 * rand(i, 4);
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide,
    emissive: new THREE.Color(color), emissiveIntensity: 0.0 });
  const rings = [];
  for (let layer = 0; layer < 2; layer++) {
    const ring = new THREE.Group();
    const L = size * (layer ? 0.62 : 1);
    const geo = petalGeometry(L, L * 0.36, kind === "cup" ? 0.55 : 0.2);
    for (let j = 0; j < petals; j++) {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.z = (j / petals) * Math.PI * 2 + layer * Math.PI / petals;
      ring.add(m);
    }
    flower.add(ring);
    rings.push(ring);
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(size * 0.13, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd166").multiplyScalar(1.3) }));
  flower.add(heart);
  heads.add(flower);

  // the stem: from the head down to the tie, then down into the paper
  const tip = pos.clone().sub(dir.clone().multiplyScalar(0.05));
  const bottom = new THREE.Vector3((rand(i, 6) - 0.5) * 0.3, -2.3, (rand(i, 7) - 0.5) * 0.3);
  const curve = new THREE.CatmullRomCurve3([bottom, TIE.clone().add(new THREE.Vector3((rand(i, 8) - 0.5) * 0.12, 0, (rand(i, 10) - 0.5) * 0.12)),
    new THREE.Vector3(pos.x * 0.45, (pos.y + TIE.y) / 2, pos.z * 0.45), tip]);
  const stemGeo = new THREE.TubeGeometry(curve, 40, 0.011, 5, false);
  const stem = new THREE.Mesh(stemGeo, new THREE.MeshLambertMaterial({ color: 0x2f6b45 }));
  scene.add(stem);

  const at = FIRST + (LAST - FIRST) * Math.pow(i / (N - 1), 0.82);
  flowers.push({ lang, phrase, flower, rings, heart, stem, stemCount: stemGeo.index.count, at, kind,
    spin: (rand(i, 11) - 0.5) * 0.6 });
});

// leaves, also written
const leaves = [];
const leafTex = petalTexture("amour · حب · 愛 · amor · liebe", "#2d6a4f", "#b7e4c7");
for (let i = 0; i < 26; i++) {
  const a = i * 2.4, r = 0.55 + 0.6 * rand(i, 20);
  const leaf = new THREE.Mesh(petalGeometry(0.85, 0.27, 0.3),
    new THREE.MeshLambertMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide }));
  leaf.position.set(Math.cos(a) * r * 0.6, 0.0 + 0.4 * rand(i, 21), Math.sin(a) * r * 0.6);
  leaf.rotation.set(0, -a, 0.5 + 0.6 * rand(i, 23));
  scene.add(leaf);
  leaves.push(leaf);
}

// the wrapping paper: a cone with a wavy rim, open at the back
const paperGeo = new THREE.CylinderGeometry(1.35, 0.16, 2.5, 96, 10, true, Math.PI * 0.62, Math.PI * 1.76);
{
  const p = paperGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), top = (y + 1.25) / 2.5;
    const wave = 1 + 0.06 * Math.sin(a * 14) * top;
    p.setXYZ(i, x * wave, y + 0.12 * Math.sin(a * 7) * top * top, z * wave);
  }
  paperGeo.computeVertexNormals();
}
const paper = new THREE.Mesh(paperGeo, new THREE.MeshLambertMaterial({ map: paperTexture(), side: THREE.DoubleSide }));
paper.position.set(0, -1.15, 0);
scene.add(paper);

// a red ribbon around the paper, with a bow in front
const ribbon = new THREE.Group();
const satin = new THREE.MeshLambertMaterial({ color: 0xb3123a, emissive: 0x3a0010 });
const band = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.035, 10, 64), satin);
band.rotation.x = Math.PI / 2;
ribbon.add(band);
for (const s of [-1, 1]) {
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 10, 32), satin);
  loop.position.set(s * 0.16, 0.02, 0.6);
  loop.rotation.y = s * 0.35;
  loop.scale.set(1.25, 0.7, 1);
  ribbon.add(loop);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.012), satin);
  tail.position.set(s * 0.09, -0.27, 0.61);
  tail.rotation.z = s * 0.25;
  ribbon.add(tail);
}
const knot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), satin);
knot.position.set(0, 0.02, 0.6);
ribbon.add(knot);
ribbon.position.set(0, -1.6, 0);
const ribbonWrap = ribbon;
scene.add(ribbon);

// floating dust, a little like pollen
const dust = new THREE.BufferGeometry();
const DUST = 900, seeds = new Float32Array(DUST * 3), dpos = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) { seeds[3 * i] = rand(i, 30); seeds[3 * i + 1] = rand(i, 31); seeds[3 * i + 2] = rand(i, 32); }
dust.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
scene.add(new THREE.Points(dust, new THREE.PointsMaterial({ color: 0xffb3c6, size: 0.018,
  transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })));

// ---------- the HUD and the log of languages ----------
const log = document.querySelector("#log"), count = document.querySelector("#count");
const clock = document.querySelector("#clock"), words = document.querySelector("#words");

// ---------- one frame ----------
window.frame = (t) => {
  let open = 0;
  for (const f of flowers) {
    const g = ease(t, f.at - 1.4, f.at - 0.2);               // the stem grows first
    f.stem.geometry.setDrawRange(0, Math.floor(f.stemCount * g / 3) * 3);
    const p = ease(t, f.at, f.at + 0.9);
    f.flower.visible = p > 0.001;
    if (p > 0.5) open++;
    const pop = p < 1 ? p * (1 + 0.25 * Math.sin(p * Math.PI)) : 1;
    f.flower.scale.setScalar(Math.max(pop, 0.001));
    f.rings.forEach((ring, layer) => {
      ring.rotation.z = f.spin * t + layer * 0.3;
      ring.children.forEach((m) => { m.rotation.y = -(1 - p) * 1.2 - (layer ? 0.35 : 0) - 0.05 * Math.sin(t * 1.5 + f.at); });
    });
    f.heart.scale.setScalar(0.8 + 0.25 * Math.sin(t * 3 + f.at * 5));
  }
  leaves.forEach((leaf, i) => { leaf.scale.setScalar(ease(t, 0.6 + i * 0.04, 1.6 + i * 0.04) + 0.0001); });
  paper.scale.setScalar(0.6 + 0.4 * ease(t, 0, 1.2));
  paper.material.opacity = 1;
  ribbonWrap.scale.setScalar(ease(t, 0.8, 1.6) + 0.0001);
  heads.rotation.y = 0.04 * Math.sin(t * 0.7);

  for (let i = 0; i < DUST; i++) {
    const a = seeds[3 * i] * 6.283 + t * 0.05, r = 1 + 3.5 * seeds[3 * i + 1];
    dpos[3 * i] = Math.cos(a) * r;
    dpos[3 * i + 1] = ((seeds[3 * i + 2] * 7 + t * 0.12) % 7) - 3;
    dpos[3 * i + 2] = Math.sin(a) * r;
  }
  dust.attributes.position.needsUpdate = true;

  // camera: rises with the bouquet, slow orbit, then backs off for the last words
  const orbit = -0.55 + t * 0.06;
  // wide, then close among the words while they open, then wide again
  const close = ease(t, 2.5, 6) - ease(t, 11.5, 14.5);
  const dist = 9.4 - 5.2 * close + 0.3 * ease(t, 15, 19);
  const y = 0.2 + 1.2 * close;
  camera.position.set(Math.sin(orbit) * dist, y + 1.3 + 0.6 * close, Math.cos(orbit) * dist);
  camera.lookAt(0, y + 0.4 * close - 0.5 * ease(t, 15, 19), 0);

  composer.render();

  // HUD
  clock.textContent = `t ${t.toFixed(2).padStart(5, "0")}s`;
  count.textContent = `languages ${open}/${N}`;
  const opened = flowers.filter((f) => t >= f.at).slice(-6).reverse();
  log.innerHTML = opened.map((f, k) =>
    `<div style="opacity:${(1 - k * 0.17).toFixed(2)}"><span class="plus">+</span> ${f.lang}<span class="say">${f.phrase}</span></div>`).join("");
  log.style.opacity = 1 - ease(t, 14.2, 15);
  words.style.opacity = ease(t, 15.4, 16.4);
  document.querySelector("#sub").style.opacity = ease(t, 16.4, 17.2);
};

// ---------- the code, scrolling under the film ----------
const KEYWORDS = /^(const|let|for|of|if|else|return|new|import|from|function|while|export|window|document|Math)$/;
function highlight(src, first = 0) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return src.split("\n").map((line, n) => {
    let html = "", rest = line;
    const rules = [[/^\/\/.*/, "c"], [/^("[^"]*"|'[^']*'|`[^`]*`)/, "s"], [/^\d+(\.\d+)?/, "n"],
      [/^[A-Za-z_$][\w$]*(?=\()/, "f"], [/^[A-Za-z_$][\w$]*/, "w"], [/^[=+\-*/<>!&|?:]+/, "o"], [/^\s+/, ""], [/^./, ""]];
    while (rest) {
      for (const [re, cls] of rules) {
        const m = rest.match(re);
        if (!m) continue;
        let c = cls;
        if (c === "w") c = KEYWORDS.test(m[0]) ? "k" : "";
        html += c ? `<span class="${c}">${esc(m[0])}</span>` : esc(m[0]);
        rest = rest.slice(m[0].length);
        break;
      }
    }
    return `<div><i>${String(first + n + 1).padStart(3)}</i>${html}</div>`;
  }).join("");
}
const code = document.querySelector("#code");
const source = await (await fetch("./bouquet.js")).text();
const from = source.indexOf("// ---------- one flower");
code.innerHTML = highlight(source.slice(from, from + 9000), source.slice(0, from).split("\n").length - 1);
const codeFrame = window.frame;
window.frame = (t) => {
  codeFrame(t);
  const max = code.scrollHeight - 640;
  code.style.transform = `translateY(${-(t / SECONDS) * max}px)`;
};
await document.fonts.ready;
window.ready = true;
