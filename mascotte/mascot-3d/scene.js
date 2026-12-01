// Scène 3D de la mascotte « Fine Print » (Three.js r160, sans build).
// Le personnage est modélisé avec des primitives arrondies : un tour (lathe) pour le corps en haricot,
// des sphères et des capsules pour les jambes, les bras et les yeux, des tores pour les lunettes et la loupe.
// La feutrine combine un matériau physique très mat avec du « sheen » (effet velours), une normal map de
// fibres générée à la volée et quelques coques transparentes qui rendent le bord duveteux.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const COLORS = { body: "#00425C", handle: "#FFC629", gold: "#D4AF37", bg: "#F5F1E8", paper: "#FBF8F1", ink: "#3A3A3A" };

// ---------- Rendu, caméra, contrôles ----------
const host = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap; // ombres floues, proches des ContactShadows de R3F
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(COLORS.bg);
// Environnement neutre pour que l'or et le verre aient quelque chose à refléter
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(1.4, 3.6, 9.4);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.45, 1.0, 0.9);
controls.enableDamping = true;
controls.minDistance = 4;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.47; // on ne passe jamais sous le sol
controls.enablePan = false;

// ---------- Lumières : studio doux ----------
scene.add(new THREE.HemisphereLight("#fffaf0", "#d9cfbf", 0.7));
const key = new THREE.DirectionalLight("#fff6e8", 2.4); // lumière principale, en haut à gauche
key.position.set(-3.5, 6, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 12;
key.shadow.blurSamples = 24;
key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -4, right: 5, top: 5, bottom: -3, near: 1, far: 20 });
scene.add(key);
const fill = new THREE.DirectionalLight("#e6f1ff", 0.55); // débouchage doux à droite
fill.position.set(4, 2.5, 5);
scene.add(fill);

// ---------- Textures générées ----------
// Carte de hauteur « fibres » : de petits traits clairs et sombres, puis conversion en normal map.
function fiberCanvas(size = 512, count = 9000) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#808080"; g.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    const x = Math.random() * size, y = Math.random() * size, a = Math.random() * Math.PI, l = 3 + Math.random() * 9;
    const v = Math.random() < 0.5 ? 40 + Math.random() * 50 : 170 + Math.random() * 60;
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 0.6 + Math.random() * 0.9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}
function normalFromHeight(src, strength = 2.2) {
  const s = src.width, h = src.getContext("2d").getImageData(0, 0, s, s).data;
  const out = document.createElement("canvas"); out.width = out.height = s;
  const og = out.getContext("2d"), img = og.createImageData(s, s);
  const H = (x, y) => h[(((y + s) % s) * s + ((x + s) % s)) * 4] / 255;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const n = new THREE.Vector3(-dx, -dy, 1).normalize(), i = (y * s + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.y * 0.5 + 0.5) * 255; img.data[i + 2] = (n.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  return out;
}
// Masque de duvet pour les coques : points blancs épars sur fond noir (canal vert lu par alphaMap)
function fuzzCanvas(size = 256, count = 2600) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + Math.random() * 0.5})`; g.fillRect(Math.random() * size, Math.random() * size, 1.2, 1.2); }
  return c;
}
const repeatTex = (canvas, r, color = false) => {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
};
const fiberNormal = repeatTex(normalFromHeight(fiberCanvas()), 3);
const fuzzAlpha = repeatTex(fuzzCanvas(), 5);

// ---------- Matériaux ----------
const felt = new THREE.MeshPhysicalMaterial({
  color: COLORS.body, roughness: 0.95, metalness: 0,
  sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color("#6fb6d6"),
  normalMap: fiberNormal, normalScale: new THREE.Vector2(0.7, 0.7), envMapIntensity: 0.35,
});
const feltDark = felt.clone(); feltDark.color = new THREE.Color("#00374D");
const gold = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.9, roughness: 0.3 });
const handleMat = new THREE.MeshStandardMaterial({ color: COLORS.handle, metalness: 0, roughness: 0.4 });
const glass = new THREE.MeshPhysicalMaterial({ color: "#d8eef7", metalness: 0, roughness: 0.04, transmission: 0.9, thickness: 0.08, ior: 1.45, transparent: true, opacity: 1 });
const lensGlass = glass.clone(); lensGlass.transmission = 0.95; lensGlass.color = new THREE.Color("#eef8fc");
const eyeWhite = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.25, clearcoat: 0.6 });
const pupilMat = new THREE.MeshPhysicalMaterial({ color: "#0f1418", roughness: 0.2, clearcoat: 1 });
const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });

// ---------- Aides ----------
const mesh = (geo, mat, { cast = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
// Cylindre ou capsule tendu entre deux points
function between(a, b, radius, mat, capsule = false) {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
  const geo = capsule ? new THREE.CapsuleGeometry(radius, Math.max(0.001, len - 2 * radius), 8, 20) : new THREE.CylinderGeometry(radius, radius, len, 24);
  const m = mesh(geo, mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

// ---------- Personnage ----------
const mascot = new THREE.Group();
scene.add(mascot);
// « character » pivote autour des pieds ; il se penche à peine vers l'avant, vers le parchemin.
const character = new THREE.Group();
character.rotation.set(0.06, 0, 0);
mascot.add(character);

// Corps en capsule : profil de super-ellipse (flancs presque droits), dôme un peu plus étroit en haut
const H = 2.3, R = 0.9, N = 2.8;
const BODY_Y = 0.42;
const profile = [];
for (let i = 0; i <= 56; i++) {
  const y = (i / 56) * H, u = (y - H / 2) / (H / 2);
  const r = R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), N)), 1 / N) * (1 - 0.07 * u);
  profile.push(new THREE.Vector2(Math.max(r, 0.0001), y));
}
const bodyGeo = new THREE.LatheGeometry(profile, 72);
const body = mesh(bodyGeo, felt);
body.name = "body";
body.position.y = BODY_Y;
body.scale.z = 0.85;
character.add(body);
// Coques de duvet : copies légèrement plus grandes, presque transparentes, qui floutent la silhouette
for (let i = 1; i <= 3; i++) {
  const shell = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: "#0b5672", roughness: 1, alphaMap: fuzzAlpha, transparent: true, opacity: 0.4 / i, depthWrite: false }));
  shell.position.copy(body.position); shell.scale.set(1 + 0.01 * i, 1 + 0.005 * i, 0.85 * (1 + 0.01 * i));
  character.add(shell);
}

// Jambes courtes et trapues, bien séparées
const legs = new THREE.Group(); legs.name = "legs";
for (const [x, z] of [[-0.42, 0.12], [0.44, 0.06]]) {
  const leg = mesh(new THREE.SphereGeometry(0.3, 40, 28), feltDark);
  leg.position.set(x, 0.24, z); leg.scale.set(1, 0.8, 1.15);
  legs.add(leg);
}
character.add(legs);

// Yeux : blanc, grosse pupille, reflet. Regard vers le bas et la droite, vers le parchemin.
const EYE_Y = 1.72;
const eyes = new THREE.Group(); eyes.name = "eyes";
eyes.position.set(0, EYE_Y, 0);
for (const x of [-0.285, 0.285]) {
  const eye = new THREE.Group(); eye.position.set(x, 0, 0.66);
  const white = mesh(new THREE.SphereGeometry(0.17, 40, 28), eyeWhite, { cast: false }); white.scale.z = 0.6; eye.add(white);
  const pupil = mesh(new THREE.SphereGeometry(0.105, 32, 20), pupilMat, { cast: false }); pupil.position.set(0.045, -0.055, 0.075); pupil.scale.z = 0.5; eye.add(pupil);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 8), shine); glint.position.set(0.01, -0.02, 0.13); eye.add(glint);
  eyes.add(eye);
}
character.add(eyes);

// Lunettes rondes à monture dorée, un peu plus écartées que les yeux, branches vers l'arrière
const glasses = new THREE.Group(); glasses.name = "glasses";
for (const x of [-0.365, 0.365]) {
  const rim = mesh(new THREE.TorusGeometry(0.27, 0.021, 16, 64), gold); rim.position.set(x, EYE_Y + 0.02, 0.86); glasses.add(rim);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 48), glass); lens.position.set(x, EYE_Y + 0.02, 0.855); glasses.add(lens);
  const s = Math.sign(x);
  const hinge = mesh(new THREE.SphereGeometry(0.03, 12, 8), gold); hinge.position.set(s * 0.63, EYE_Y + 0.1, 0.84); glasses.add(hinge);
  glasses.add(between(new THREE.Vector3(s * 0.63, EYE_Y + 0.1, 0.84), new THREE.Vector3(s * 0.8, EYE_Y + 0.2, 0.15), 0.016, gold));
}
const bridge = mesh(new THREE.TorusGeometry(0.06, 0.018, 10, 24, Math.PI), gold); bridge.position.set(0, EYE_Y + 0.03, 0.87); glasses.add(bridge);
character.add(glasses);

// Loupe tenue devant le ventre : verre face à nous, gros manche jaune qui part vers le haut et la gauche.
// Le groupe pivote autour du poing (fp-read dans la version 2D).
const lensCenter = new THREE.Vector3(0.36, 1.2, 1.06);
const handleDir = new THREE.Vector3(-0.97, 0.22, -0.12).normalize();
const lensR = 0.38, ferruleLen = 0.1, handleLen = 0.92;
const fistAt = lensCenter.clone().addScaledVector(handleDir, lensR + 0.04 + ferruleLen + 0.26);
const magnifier = new THREE.Group(); magnifier.name = "magnifier";
magnifier.position.copy(fistAt);
character.add(magnifier);
{
  const local = (v) => v.clone().sub(fistAt);
  const rimEdge = lensCenter.clone().addScaledVector(handleDir, lensR + 0.03);
  const ferruleEnd = rimEdge.clone().addScaledVector(handleDir, ferruleLen);
  magnifier.add(between(local(rimEdge), local(ferruleEnd), 0.085, gold));
  magnifier.add(between(local(ferruleEnd.clone().addScaledVector(handleDir, -0.02)), local(ferruleEnd.clone().addScaledVector(handleDir, handleLen)), 0.11, handleMat, true));
  const normal = new THREE.Vector3(0, 0.18, 1).normalize();
  const rim = mesh(new THREE.TorusGeometry(lensR + 0.02, 0.045, 20, 80), gold);
  rim.position.copy(local(lensCenter)); rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  magnifier.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(lensR, lensR, 0.035, 64), lensGlass);
  disc.position.copy(local(lensCenter)); disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  magnifier.add(disc);
}

// Bras : le gauche du personnage (à gauche de l'image) serre le manche, l'autre pend le long du corps
const arms = new THREE.Group(); arms.name = "arms";
arms.add(between(new THREE.Vector3(-0.8, 1.48, 0.22), fistAt.clone().add(new THREE.Vector3(0.02, -0.05, -0.02)), 0.15, felt, true));
const fist = mesh(new THREE.SphereGeometry(0.17, 28, 20), felt); fist.position.copy(fistAt).add(new THREE.Vector3(0, -0.04, 0.02)); fist.scale.set(1.15, 1, 1); arms.add(fist);
arms.add(between(new THREE.Vector3(0.84, 1.55, 0.12), new THREE.Vector3(1.0, 1.02, 0.22), 0.14, felt, true));
character.add(arms);

// ---------- Parchemin ----------
// Posé au sol devant le personnage, en biais ; le titre est du côté du personnage, le bout s'enroule vers nous.
const scroll = new THREE.Group(); scroll.name = "scroll";
scroll.position.set(0.95, 0, 1.6);
scroll.rotation.y = -0.32;
scene.add(scroll);
const paperW = 2.6, paperD = 1.45;
function paperCanvas() {
  const W = 2048, Hh = Math.round(2048 * paperD / paperW), c = document.createElement("canvas"); c.width = W; c.height = Hh;
  const g = c.getContext("2d");
  g.fillStyle = COLORS.paper; g.fillRect(0, 0, W, Hh);
  const line = (x, y, w) => { g.beginPath(); g.roundRect(x, y, w, 12, 6); g.fill(); };
  g.fillStyle = COLORS.ink; g.textAlign = "center";
  g.font = "400 92px Georgia, 'Times New Roman', serif"; g.fillText("Terms and Conditions", W / 2, 135);
  g.textAlign = "left";
  const X = 120, sections = ["1. Use of Service", "2. Data and Privacy", "3. Limitations"];
  sections.forEach((s, i) => {
    const y = 290 + i * 290;
    g.fillStyle = COLORS.ink; g.font = "700 56px Georgia, 'Times New Roman', serif"; g.fillText(s, X, y);
    const after = X + g.measureText(s).width + 40;
    g.fillStyle = "rgba(58,58,58,0.32)";
    line(after, y - 22, W - after - 120);
    for (let k = 0; k < 4; k++) line(X, y + 40 + k * 44, W - 2 * X - ((k * 131 + i * 57) % 260));
  });
  return c;
}
const paperTex = new THREE.CanvasTexture(paperCanvas());
paperTex.colorSpace = THREE.SRGBColorSpace; paperTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const paper = mesh(new THREE.PlaneGeometry(paperW, paperD), new THREE.MeshStandardMaterial({ map: paperTex, color: "#ece6d8", roughness: 1, envMapIntensity: 0.2 }), { cast: false });
paper.rotation.x = -Math.PI / 2; // le haut de la texture (le titre) part vers le fond, vers le personnage
paper.position.y = 0.004;
scroll.add(paper);
// Bout enroulé côté spectateur
const roll = mesh(new THREE.CylinderGeometry(0.065, 0.065, paperW, 40), new THREE.MeshStandardMaterial({ color: "#f1eadc", roughness: 0.85 }));
roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.065, paperD / 2 + 0.06);
scroll.add(roll);

// ---------- Sol : ombres portées + ombre de contact sous les pieds ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
{
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"), grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, "rgba(0,30,42,0.55)"); grd.addColorStop(1, "rgba(0,30,42,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(0, 0.008, 0.1); scene.add(blob);
}

// ---------- Animation légère : balancement, clignement, loupe qui lit ----------
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  if (!reduce) {
    character.rotation.z = Math.sin(t * 0.9) * 0.022;
    magnifier.rotation.z = Math.sin(t * 1.1) * 0.06;
    const phase = t % 4.2; // clignement toutes les 4,2 s
    eyes.scale.y = phase > 4.02 ? Math.max(0.08, Math.abs(Math.cos(((phase - 4.02) / 0.18) * Math.PI))) : 1;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h;
  camera.fov = w / h < 1 ? 30 / (w / h) ** 0.85 : 30; // un peu plus large en portrait pour garder le personnage entier
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
animate();
