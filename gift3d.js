// ฉาก 3D ของหน้าของขวัญและหน้าอวยพร (embed) โมเดลสร้างจาก blender/build_scene.py
// แนวคิดต้นไม้แขวนโพลารอยด์ได้แรงบันดาลใจจาก github.com/gracetyy/christmas-tree (MIT, © 2025 gracetyy)
import * as THREE from "./vendor/three-lite.js"; // three.js 0.188 (MIT) รวมเฉพาะส่วนที่ใช้
const { GLTFLoader, OrbitControls, MeshoptDecoder } = THREE;

const TAU = Math.PI * 2, Z0 = 0.75, Z1 = 6.15, R0 = 2.45;
const radius = (y) => R0 * Math.max(0, 1 - (y - Z0) / (Z1 - Z0)) ** 0.92 + 0.06; // สูตรเดียวกับใน Blender
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// แสงตามชั่วโมงเวลาไทย (ปลายธันวาคม: ขึ้นราว 6:35 ตกราว 17:55)
// เช้าตรู่ (5:00-6:50) กับใกล้เย็นถึงพลบค่ำ (16:30-19:00) มีหลายจุดสี ฟ้าจะได้ไล่ต่อเนื่องไม่กระโดด
//  ชม.   ฟ้าบน    ขอบฟ้า   แสงหลัก  แรง  ฟ้าส่อง พื้นสะท้อน แรง ไฟ  ดาว  แถบสีกลางฟ้า
const SKY = [
  [0.0, "#0a1230", "#2a3c70", "#a9c0ff", 1.05, "#5670b8", "#26335e", 0.75, 1.0, 1.0, "#18244e"],
  [4.9, "#0c1636", "#31427a", "#a9c0ff", 0.98, "#5670b8", "#2a3866", 0.75, 1.0, 0.95, "#1c2958"],
  [5.7, "#1c2a62", "#c56f8e", "#c9a0dc", 0.8, "#7a78bd", "#54497f", 0.8, 0.92, 0.5, "#6a539a"],
  [6.3, "#3c5cae", "#ff9d6b", "#ffa884", 1.15, "#b19cd2", "#a27a93", 0.9, 0.55, 0.06, "#ee8a9c"],
  [6.9, "#6b9be0", "#ffcf9c", "#ffc890", 2.2, "#c6cdf0", "#cfb0ac", 1.0, 0.2, 0, "#ffc3b4"],
  [8.5, "#7fb0e8", "#f9e8d8", "#ffe2bd", 2.5, "#c3d9f7", "#c9c4cb", 0.95, 0, 0, "#c3d2e6"],
  [12.0, "#5f9ee4", "#d6e8fa", "#fff1dc", 3.0, "#c4dcfa", "#cfd6e2", 1.0, 0, 0, "#a5c9f0"],
  [15.5, "#6fa4e0", "#f3e6cf", "#ffe0b0", 2.7, "#c0d4f2", "#cbbfb8", 0.95, 0, 0, "#bccbdc"],
  [16.6, "#5f8fd8", "#ffd08c", "#ffbf78", 2.5, "#c2c4ea", "#cda98f", 0.92, 0.12, 0, "#ffd9ae"],
  [17.4, "#4a62b8", "#ff9148", "#ff9048", 1.9, "#ad9cd4", "#b07a72", 0.86, 0.5, 0, "#f5847c"],
  [18.0, "#30367e", "#ef5c74", "#f07c8e", 0.95, "#8f78c2", "#7a4f7c", 0.82, 0.82, 0.12, "#a44e98"],
  [18.5, "#1a2459", "#7d4a8c", "#b59ce4", 0.82, "#6b6cbc", "#453f76", 0.78, 0.96, 0.55, "#463e80"],
  [19.2, "#0f1a40", "#38467f", "#a9c0ff", 0.95, "#5a72b8", "#2a3866", 0.75, 1.0, 0.9, "#212e60"],
  [24.0, "#0a1230", "#2a3c70", "#a9c0ff", 1.05, "#5670b8", "#26335e", 0.75, 1.0, 1.0, "#18244e"],
].map((k) => k.map((v) => (typeof v === "string" ? new THREE.Color(v) : v)));
function skyAt(h) {
  let i = 0; while (h >= SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  return a.map((v, k) => (v.isColor ? v.clone().lerp(b[k], t) : v + (b[k] - v) * t));
}
function sunDir(h) {
  const day = h > 6 && h < 18.3, t = day ? (h - 6) / 12.3 : 0;
  const az = day ? -1.7 + t * 3.7 : -2.25, el = day ? 0.1 + Math.sin(t * Math.PI) * 0.78 : 0.5;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}
function periodName(h) {
  return h < 5 || h >= 19 ? "กลางคืน" : h < 7 ? "เช้าตรู่" : h < 11 ? "ตอนเช้า" : h < 13 ? "กลางวัน" : h < 16 ? "ตอนบ่าย" : h < 17.8 ? "ใกล้เย็น" : "พลบค่ำ";
}

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function fitText(x, text, max) { let s = [...text]; while (s.length > 1 && x.measureText(s.join("") + (s.length < [...text].length ? "…" : "")).width > max) s.pop(); return s.join("") + (s.length < [...text].length ? "…" : ""); }
const tagTexture = (name) => canvasTexture(256, 96, (x, w, h) => {
  x.fillStyle = "#e5b04a"; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 18); x.fill();
  x.fillStyle = "#fffaf0"; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 13); x.fill();
  x.fillStyle = "#1b2742"; x.font = "500 42px Mali, Anuphan, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(fitText(x, name, w - 40), w / 2, h / 2 + 3);
});
const polaroidTexture = (name, img) => canvasTexture(256, 316, (x, w, h) => {
  x.fillStyle = "#fffdf8"; x.fillRect(0, 0, w, h); x.fillStyle = "#c9d3e6"; x.fillRect(14, 14, 228, 228);
  if (img) { const k = Math.max(228 / img.naturalWidth, 228 / img.naturalHeight), a = 228 / k; x.drawImage(img, (img.naturalWidth - a) / 2, (img.naturalHeight - a) / 2, a, a, 14, 14, 228, 228); }
  x.fillStyle = "#1b2742"; x.font = "500 36px Mali, Anuphan, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(fitText(x, name, w - 36), w / 2, 280);
});
// ใบพิเศษ (w.star) แขวนเป็นหัวใจดวงใหญ่
const heartAt = (t) => [(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 17];
const heartPath = (x, w, k) => { x.beginPath(); for (let i = 0; i < 90; i++) { const [a, b] = heartAt((i / 90) * TAU); x.lineTo(w / 2 + (a * k * w) / 2, w / 2 - (b * k * w) / 2); } x.closePath(); };
const heartPhoto = (img) => canvasTexture(512, 512, (x, w) => {
  const g = x.createLinearGradient(0, 0, w, w); g.addColorStop(0, "#ffc4d6"); g.addColorStop(1, "#e0527f"); heartPath(x, w, 0.99); x.fillStyle = g; x.fill(); x.clip();
  if (img) { // เยื้องซ้ายนิดหนึ่ง ให้เห็นหน้าทั้งสองคนในกรอบหัวใจ
    const k = Math.max((w * 0.95) / img.naturalWidth, (w * 0.95) / img.naturalHeight) * 1.06, a = img.naturalWidth * k, b = img.naturalHeight * k;
    x.drawImage(img, Math.min(w * 0.025, Math.max(w * 0.975 - a, w / 2 - a * 0.42)), (w - b) / 2, a, b);
  }
});
const heartGlow = () => canvasTexture(256, 256, (x, w) => { x.shadowColor = "#ff7fa8"; x.strokeStyle = "#ff9dbb"; x.lineWidth = 5; for (const b of [34, 20, 9]) { x.shadowBlur = b; heartPath(x, w, 0.6); x.stroke(); } });
const heartDot = () => canvasTexture(64, 64, (x, w) => { heartPath(x, w, 0.92); x.fillStyle = "#fff"; x.fill(); });
const ribbonTexture = (name) => canvasTexture(512, 144, (x, w, h) => {
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, 40); x.fill(); x.fillStyle = "#c92f63"; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 33); x.fill();
  x.fillStyle = "#fff"; x.font = "500 68px Mali, Anuphan, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(fitText(x, name, w - 60), w / 2, h / 2 + 5);
});
const loadImage = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export async function createScene(host, { wishes, clock, hour = null, onPick, onTime, getPhoto, headroom, onGrab, embed = false, journey = false, footroom, side, light = null, onSlow }) { // journey = ฉากเต็มจอที่กล้องเดินตามการเลื่อนหน้า, light = ไฟบนต้นติดถึงไหน 0-1 (null = ติดหมดตลอด)
  const small = Math.min(screen.width, screen.height) < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(devicePixelRatio, small ? (embed ? 1.5 : 1.75) : 2); renderer.setPixelRatio(ratio);
  const canvas = renderer.domElement; canvas.className = "scene"; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "ต้นคริสต์มาสกลางหิมะ ลากเพื่อหมุนดูรอบต้น");

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.1, 600);
  scene.fog = new THREE.Fog(0xffffff, 26, 150);
  const [gltf] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("assets/scene.glb"),
    Promise.race([document.fonts?.load("500 36px Mali", "กA"), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}),
  ]);
  scene.add(gltf.scene);
  const get = (n) => gltf.scene.getObjectByName(n), glow = glowTexture(), lamp = { value: 0 }, time = { value: 0 }, on = { value: light === null ? 2 : 0 }, wave = { value: -1 }; // on = ไฟติดถึงไหน, wave = หัวคลื่นแสง

  // ---- วัสดุ: ช่อง alpha ของสีเก็บแสงไฟที่อบมาจาก Blender ----
  const emissive = {}, metals = [], done = new Set();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material, far = o.name.startsWith("Mountains"), land = o.name.startsWith("Terrain");
    o.receiveShadow = !far; o.castShadow = !far && !land && !["Window", "LampGlass", "Bulb"].includes(m.name);
    if (done.has(m)) return; done.add(m);
    if (["Window", "LampGlass", "Bulb"].includes(m.name)) { m.vertexColors = false; emissive[m.name] = m; return; }
    if (m.name === "Metal") metals.push(m);
    m.shadowSide = THREE.DoubleSide;
    m.onBeforeCompile = (s) => {
      s.uniforms.uLamp = lamp;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLamp;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\nfloat warm = vColor.a / max(.12, 1. - vColor.a);\ntotalEmissiveRadiance += diffuseColor.rgb * warm * uLamp * vec3(2.1, 1.12, .42);\n#endif");
      if (m.name !== "Foliage" || light === null) return; // ใบไม้รอบไฟที่ติดแล้วจะอุ่นสว่างตามไปด้วย
      s.uniforms.uOn = on; s.uniforms.uWave = wave;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = (modelMatrix * vec4(transformed, 1.)).y;");
      s.fragmentShader = s.fragmentShader.replace("uniform float uLamp;", "uniform float uLamp, uOn, uWave;\nvarying float vH;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat up = 1. - pow(1. - clamp((vH - .95) / 4.95, 0., 1.), .8), near = exp(-pow((up - uWave) * 9., 2.));\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.7, 1.15, .6) * smoothstep(-.1, .02, uOn - up) * (.1 + .62 * uLamp + near * (.4 + .8 * uLamp));");
    };
  });

  // ---- ท้องฟ้า ----
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, tint: { value: new THREE.Color() }, stars: { value: 0 }, time };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, tint; uniform float stars, time;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        vec3 v = normalize(d); float h = max(v.y, 0.); vec3 c = mix(mix(low, mid, smoothstep(0., .2, h)), top, smoothstep(.1, .62, h));
        float s = max(dot(v, sun), 0.);
        c += tint * (pow(s, 7.) * .22 + pow(s, 60.) * .35) * (1. - stars * .75);
        c += mix(tint * 5., vec3(1.5, 1.6, 1.9), stars) * smoothstep(mix(.9992, .9990, stars), mix(.9996, .9992, stars), s);
        if (stars > .01 && v.y > .02) {
          vec3 g = floor(v * 95.), f = fract(v * 95.) - .5; float r = hash(g);
          c += vec3(.85, .92, 1.) * step(.984, r) * smoothstep(.32, .05, length(f)) * stars * smoothstep(.02, .3, v.y) * (.55 + .45 * sin(time * (1. + r * 2.) + r * 90.)) * 1.3;
        }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, sky.material));
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(380, 24).rotateX(-Math.PI / 2).translate(0, -6, 0), new THREE.MeshBasicMaterial()); envScene.add(envGround);
  let env = null;

  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1536 : 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035;
  const fill = new THREE.PointLight("#ffcf94", 0, 9, 1.4); scene.add(fill); // ไฟนุ่มตามกล้อง ให้อ่านการ์ดตอนกลางคืนได้

  // ---- แสงฟุ้งรอบดวงไฟ ----
  const glowPoints = (list, size, color) => {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
    const m = new THREE.PointsMaterial({ map: glow, size, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return m;
  };
  const at = (n) => get(n).getWorldPosition(new THREE.Vector3()).toArray(); gltf.scene.updateMatrixWorld(true);
  const halos = [[glowPoints([0, 1, 2, 3, 4, 5].flatMap((i) => at("LampPoint" + i)), 3.4, "#ffb765"), 0.6], [glowPoints(at("CabinLight"), 6, "#ff9d4a"), 0.32], [glowPoints(get("Fence").userData.bulbs, 0.42, "#ffc878"), 0.8]];

  // ---- ต้นไม้ ----
  const tree = get("Tree"); const deco = new THREE.Group(); tree.add(deco); tree.visible = false;
  const helix = (turns, n, off, lift = 0.05) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = 0.95 + 4.95 * (1 - (1 - t) ** 1.25), a = off + TAU * turns * t, r = radius(y) + lift; return new THREE.Vector3(Math.sin(a) * r, y - 0.05 * Math.sin(t * 90), Math.cos(a) * r); });
  const brass = new THREE.MeshStandardMaterial({ color: "#e0a63c", metalness: 0.95, roughness: 0.28 }); metals.push(brass);
  const garland = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix(5.5, 260, 1.2, 0.02)), 520, 0.02, 5), brass); garland.castShadow = false; deco.add(garland);
  const fairy = helix(8, small ? 300 : 420, 0, 0.06), fg = new THREE.BufferGeometry().setFromPoints(fairy);
  const tones = ["#ffd58a", "#ffd58a", "#ffe9c4", "#ff8f7a", "#9fc4ff"].map((c) => new THREE.Color(c));
  fg.setAttribute("color", new THREE.Float32BufferAttribute(fairy.flatMap((_, i) => tones[(i * 7) % 5].toArray()), 3)); fg.setAttribute("seed", new THREE.Float32BufferAttribute(fairy.map((_, i) => (i * 0.618) % 1), 1)); fg.setAttribute("order", new THREE.Float32BufferAttribute(fairy.map((_, i) => i / (fairy.length - 1)), 1)); // order = 0 โคน ถึง 1 ยอด
  const fairyU = { map: { value: glow }, time, power: { value: 1 }, px: { value: 1 }, on, wave };
  const fairyPts = new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: fairyU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float seed, order; varying vec3 c; varying float k; uniform float time, power, px, on, wave; void main(){ float t = .62 + .38 * sin(time * (.8 + seed * 1.6) + seed * 40.), w = exp(-pow((order - wave) * 15., 2.)); k = smoothstep(-.03, 0., on - order); w *= k; c = color * (t * power * mix(.1, 1., k) + w * 1.5); vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = px * ${light === null ? "1." : "1.3"} * (.17 + .10 * power) * mix(.5, 1., k) * (1. + w * .8) / -p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: "uniform sampler2D map; varying vec3 c; varying float k; void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(c * a * 1.5 + vec3(pow(a, 6.)) * .8 * k, a); }",
  })); deco.add(fairyPts);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ffc86a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.position.set(0, 6.35, 0); halo.scale.setScalar(4.2); tree.add(halo);
  // ไฟไล่ติดจากโคนขึ้นไปถึงระดับ light ถึงยอดเมื่อไรหมวกจะเปล่งแสง
  const fl = { run: false, from: 0, to: 0, t: 0, wait: 0, secs: 1, crown: 0, burst: 0, base: 0.5 };
  function glowTo(level, wait = 0) {
    if (light === null) return; const now = Math.min(1, fairyU.on.value); light = clamp(level);
    Object.assign(fl, { run: true, from: now, to: light, t: 0, wait, secs: 1.2 + 2.6 * light }); if (calm) { fairyU.on.value = light; fl.run = false; }
  }
  function stepLights(dt) {
    if (light === null) return;
    if (fl.run) {
      fl.t += dt; const x = clamp((fl.t - fl.wait) / fl.secs), head = Math.max(fl.to, fl.from) * x; // head = หัวคลื่นแสงที่วิ่งขึ้นต้น
      fairyU.wave.value = x > 0 && x < 1 ? head : -1; fairyU.on.value = fl.to >= fl.from ? Math.max(fl.from, Math.min(fl.to, head)) : fl.from + (fl.to - fl.from) * x; if (x >= 1) fl.run = false;
    }
    const full = fairyU.on.value > 0.999; if (full && fl.crown < 0.02) fl.burst = 1;
    fl.crown += ((full ? 1 : 0) - fl.crown) * (calm ? 1 : 1 - Math.exp(-dt * 2.2)); fl.burst *= Math.exp(-dt * 1.3);
    halo.material.opacity = fl.base * (0.2 + 0.8 * fl.crown) + 0.25 * fl.crown + 0.3 * fl.burst; halo.scale.setScalar(4.2 * (1 + 0.2 * fl.crown + 0.7 * fl.burst));
  }

  // ---- คำอวยพรบนต้น ----
  const n = wishes.length, size = clamp(Math.sqrt(33 / Math.max(n, 1)) * 0.95, 0.3, 1.12), star = wishes.findIndex((w) => w.star), few = n < 10 && star < 0, yA = few ? 2.3 : clamp(1.28 + 0.72 * size, 1.6, 2.1), yB = few ? 4.5 : 5.15, k2 = (radius(yB) / radius(yA)) ** 2;
  const colors = ["#c22a45", "#e2a93a", "#3f66b5", "#f1f4fb", "#1f7a58"], balls = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: c === "#f1f4fb" ? 0.35 : 0.6, roughness: 0.2, emissive: c, emissiveIntensity: 0 })); metals.push(...balls);
  const gBall = new THREE.SphereGeometry(0.2, 28, 18), gCap = new THREE.CylinderGeometry(0.05, 0.06, 0.06, 12).translate(0, 0.215, 0), gTag = new THREE.PlaneGeometry(0.56, 0.21), gPol = new THREE.PlaneGeometry(0.64, 0.79), cards = [];
  const cardMat = (map) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#fff3e0", emissiveMap: map, emissiveIntensity: 0 }); cards.push(m); return m; };
  const base = size, starSize = Math.max(1.35, size * 1.45), hearts = [];
  const heart = (w, sway) => {
    const g = new THREE.Group(), S = 0.42; g.position.y = -0.28; sway.add(g);
    const mat = cardMat(heartPhoto()), pic = new THREE.Mesh(new THREE.PlaneGeometry(2 * S, 2 * S), mat); pic.castShadow = true;
    const pink = new THREE.MeshStandardMaterial({ color: "#ffa0bd", metalness: 0.1, roughness: 0.25, emissive: "#ff6a98", emissiveIntensity: 0.5 }); metals.push(pink);
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => { const [a, b] = heartAt((i / 64) * TAU); return new THREE.Vector3(a * S, b * S, 0); }), true), 160, 0.03, 10, true), pink); rim.castShadow = true;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.18), cardMat(ribbonTexture(w.author))); tag.position.set(0, -0.42, 0.045);
    const aura = new THREE.Mesh(new THREE.PlaneGeometry((2 * S) / 0.6, (2 * S) / 0.6), new THREE.MeshBasicMaterial({ map: heartGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); aura.position.z = 0.02;
    // หัวใจดวงเล็กลอยขึ้นรอบใบ
    const N = 16, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Array(N * 3).fill(0), 3)); geo.setAttribute("seed", new THREE.Float32BufferAttribute(Array.from({ length: N }, (_, i) => (i + 0.5) / N), 1));
    const float = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: heartDot() }, time, px: fairyU.px },
      vertexShader: "attribute float seed; varying float a; varying vec3 c; uniform float time, px; void main(){ float t = fract(time * .11 + seed * 7.31), s = seed * 40.; vec3 p = vec3((fract(seed * 5.77) - .5) * 1.25 + sin(time * .9 + s) * .05, -.6 + t * 1.45, .1 + .22 * fract(seed * 3.3)); a = smoothstep(0., .15, t) * smoothstep(1., .6, t); c = mix(vec3(1., .42, .6), vec3(1., .8, .87), fract(seed * 9.1)); vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = px * (.045 + .05 * fract(seed * 11.7)) / -v.z; gl_Position = projectionMatrix * v; }",
      fragmentShader: "uniform sampler2D map; varying float a; varying vec3 c; void main(){ gl_FragColor = vec4(c, texture2D(map, gl_PointCoord).a * a * .95);\n#include <colorspace_fragment>\n}" })); float.frustumCulled = false; float.visible = !calm;
    g.add(pic, rim, tag, aura, float); hearts.push(aura.material);
    const setImg = async (src) => { const img = await loadImage(src), old = mat.map; mat.map = mat.emissiveMap = heartPhoto(img); mat.needsUpdate = true; old.dispose(); };
    if (w.photo) (w.thumb ? setImg(w.thumb) : Promise.resolve()).catch(() => {}).then(() => getPhoto(w.id)).then(setImg).catch(() => {}); // ใบใหญ่ใช้รูปเต็มถึงจะคม
  };
  const make = (w, i, y, theta) => { // w.blank = ลูกบอลไม่มีชื่อ ใช้ในหน้าอวยพรที่ยังไม่ให้ใครเห็นว่าใครเขียนแล้ว
    const hang = new THREE.Group(), sway = new THREE.Group(), size = w.star ? starSize : base; hang.add(sway);
    if (w.star) heart(w, sway);
    else if (w.photo) {
      const mat = cardMat(polaroidTexture(w.author)); const p = new THREE.Mesh(gPol, mat); p.position.y = -0.3; p.castShadow = true; sway.add(p);
      const setImg = async (src) => { const img = await loadImage(src), old = mat.map; mat.map = mat.emissiveMap = polaroidTexture(w.author, img); mat.needsUpdate = true; old.dispose(); };
      if (w.thumb) setImg(w.thumb).catch(() => {}); else w.lazy = () => { w.lazy = null; getPhoto(w.id).then(setImg).catch(() => {}); };
    } else {
      const b = new THREE.Mesh(gBall, balls[i % 5]); b.castShadow = true; sway.add(b, new THREE.Mesh(gCap, brass));
      if (!w.blank) { const t = new THREE.Mesh(gTag, cardMat(tagTexture(w.author))); t.position.set(0, -0.31, 0.03); sway.add(t); }
    }
    const r = radius(y - 0.5 * size) + (w.photo || w.star ? 0.17 : 0.17 * size + 0.05);
    hang.position.set(Math.sin(theta) * r, y, Math.cos(theta) * r); hang.rotation.y = theta; hang.scale.setScalar(size); deco.add(hang);
    return { hang, sway, theta, y, r, size, born: 0, big: 1, fall: 0 };
  };
  const spots = (n) => Array.from({ length: n }, (_, i) => {
    const f = (i + 0.5) / n, u = (1 - Math.sqrt(1 - f * (1 - k2))) / (1 - Math.sqrt(k2));
    return [yA + (yB - yA) * u, few ? (i - (n - 1) / 2) * 0.72 - 0.22 : i * 2.399963]; // มีน้อยให้เรียงอยู่ด้านหน้า มีเยอะให้กระจายรอบต้น
  });
  let places = spots(n);
  if (star >= 0) { // ใบพิเศษอยู่กลางด้านหน้า ใบอื่นเว้นที่ให้รอบๆ
    const front = [3.8, -0.22], point = ([y, a], s) => { const r = radius(y - 0.5 * s) + 0.17; return new THREE.Vector3(Math.sin(a) * r, y - 0.3 * s, Math.cos(a) * r); }, mid = point(front, starSize);
    let free = []; for (let m = n - 1; free.length < n - 1; m++) free = spots(m).filter((p) => point(p, size).distanceTo(mid) > 0.52 * (starSize + size));
    places = free.slice(0, n - 1); places.splice(star, 0, front);
  }
  const items = wishes.map((w, i) => make(w, i, ...places[i]));
  { // ลูกบอลเล็กเติมช่องว่าง แตะไม่ได้
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.25 }), 110), M = new THREE.Matrix4(), c = new THREE.Color(); metals.push(m.material); let q = 0;
    for (let i = 0; i < 900 && q < 110; i++) {
      const v0 = new THREE.Vector3(), y = 0.95 + 4.8 * (1 - Math.sqrt((i * 0.7548776662) % 1)), a = i * 0.5698402910 * TAU * 3.1, r = radius(y) + 0.02, p = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
      if (items.some((o) => p.distanceTo(v0.copy(o.hang.position).setY(o.y - 0.24 * o.size)) < 0.6 * o.size)) continue; // เว้นที่ให้การ์ด
      m.setMatrixAt(q, M.makeScale(...Array(3).fill(0.8 + (i % 5) * 0.12)).setPosition(p)); m.setColorAt(q++, c.set(colors[i % 4]));
    }
    m.count = q; deco.add(m);
  }

  // ---- หิมะตกเบาๆ + ควันปล่องไฟ ----
  const flakes = small ? 950 : 1600, sg = new THREE.BufferGeometry(), sp = new Float32Array(flakes * 3), ss = new Float32Array(flakes);
  for (let i = 0; i < flakes; i++) { sp.set([Math.random() * 44 - 22, Math.random() * 16, Math.random() * 44 - 22], i * 3); ss[i] = Math.random(); }
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("seed", new THREE.BufferAttribute(ss, 1));
  const snowU = { map: { value: glow }, time, px: fairyU.px, tint: { value: new THREE.Color() } };
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: snowU, transparent: true, depthWrite: false,
    vertexShader: "attribute float seed; varying float a; uniform float time, px; void main(){ vec3 p = position; p.y = mod(p.y - time * (.42 + seed * .4), 16.) ; p.x += sin(time * .5 + seed * 60.) * .45; p.z += cos(time * .4 + seed * 80.) * .45; vec4 v = modelViewMatrix * vec4(p, 1.); a = smoothstep(.6, 2.5, -v.z) * smoothstep(16., 13., p.y); gl_PointSize = min(px * (.07 + seed * .07) / -v.z, 26.); gl_Position = projectionMatrix * v; }",
    fragmentShader: "uniform sampler2D map; uniform vec3 tint; varying float a; void main(){ float g = smoothstep(.12, .7, texture2D(map, gl_PointCoord).a); gl_FragColor = vec4(tint, g * a * .95);\n#include <colorspace_fragment>\n}" }));
  snow.frustumCulled = false; snow.visible = !calm; scene.add(snow);
  const chimney = get("Chimney").getWorldPosition(new THREE.Vector3()), smoke = calm ? [] : Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0 })); s.userData.t = i / 9; scene.add(s); return s; });

  // ---- เวลา ----
  let off = false, paused = false; // off = เลิกวาดเพราะเครื่องไม่ไหว, paused = คนดูสลับไปแบบ 2D
  const nowHour = () => (hour ?? ((clock() / 3.6e6 + 7) % 24));
  function applyTime() {
    if (off || paused) return;
    const h = nowHour(), [, top, low, key, power, up, down, amb, lit, stars, mid] = skyAt(h), dir = sunDir(h);
    skyU.top.value.copy(top); skyU.mid.value.copy(mid); skyU.low.value.copy(low); skyU.sun.value.copy(dir); skyU.tint.value.copy(key); skyU.stars.value = stars; scene.fog.color.copy(low);
    const hi = dir.clone(); hi.y = Math.max(hi.y, 0.3); sun.position.copy(hi.normalize().multiplyScalar(40)); sun.color.copy(key); sun.intensity = power * 1.1;
    hemi.color.copy(up); hemi.groundColor.copy(down); hemi.intensity = amb * (2.3 - stars * 0.9); lamp.value = lit;
    const glowing = 0.12 + lit * 0.88; emissive.Window.emissiveIntensity = 0.25 + lit * 1.5; emissive.LampGlass.emissiveIntensity = 0.2 + lit * 2.2; emissive.Bulb.emissiveIntensity = 0.35 + lit * 2.4;
    for (const [m, o] of halos) { m.opacity = o * lit; m.visible = lit > 0.02; }
    fairyU.power.value = 0.55 + 0.45 * glowing; halo.material.opacity = fl.base = 0.1 + 0.42 * lit; fill.intensity = 5 * lit;
    for (const m of cards) m.emissiveIntensity = 0.22 + 0.2 * lit; for (const m of balls) m.emissiveIntensity = 0.32 * lit;
    snowU.tint.value.set("#ffffff").lerp(new THREE.Color("#c4d2f2"), stars * 0.6); for (const s of smoke) s.material.color.copy(low).lerp(new THREE.Color("#ffffff"), 0.45);
    envGround.material.color.copy(low).multiplyScalar(0.8); env?.dispose(); env = pmrem.fromScene(envScene, 0.02); for (const m of metals) { m.envMap = env.texture; m.envMapIntensity = 0.9 + lit * 1.6; m.needsUpdate = !m.userData.env; m.userData.env = true; }
    renderer.shadowMap.needsUpdate = true;
    const mm = Math.floor(h * 60 + 1e-6); onTime?.(`${periodName(h)} เวลาไทย ${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")} น.`, h > 6.7 && h < 17.15);
  }

  // ---- กล้อง ----
  const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minPolarAngle: 0.75, maxPolarAngle: 1.66, minDistance: 2.4, maxDistance: 12, rotateSpeed: 0.7, autoRotateSpeed: 0.45 });
  if (embed) { Object.assign(controls, { enableZoom: false, minPolarAngle: 1.3, maxPolarAngle: 1.55 }); canvas.style.touchAction = "pan-y"; } // ปัดขึ้นลงยังเลื่อนหน้าเว็บได้
  let W = 1, H = 1;
  // เห็นทั้งต้น: ยอดหมวก (y 6.6) อยู่ใต้ข้อความด้านบน ฐานต้น (y -0.65) อยู่ขอบล่าง และกว้างพอเห็นทั้งพุ่ม
  const free = () => Math.max(1, W - (side?.() ?? 0)); // ความกว้างที่ไม่โดนฟอร์มบัง
  const wide = journey ? 5.6 : 6.1, needed = () => 7.25 / (1 - Math.min(((headroom?.() ?? 0) + (footroom?.() ?? 0)) / H, journey ? 0.6 : 0.4));
  const overview = () => {
    const t = Math.tan((camera.fov * Math.PI) / 360), foot = (footroom?.() ?? 0) / H, need = needed(), dist = clamp(Math.max(need, (wide * H) / free()) / (2 * t), 9, 12);
    return { y: dist * t * (1 - 2 * foot) - 0.65 - Math.max(0, 2 * dist * t - need) * 0.4, dist, phi: 1.47 };
  };
  const wrap = (a) => a - TAU * Math.round(a / TAU), sph = new THREE.Spherical(), v = new THREE.Vector3();
  let goal = null, turning = -1, selected = -1, opened = false, t0 = 0, idle = 0;
  const place = () => { const o = overview(); controls.target.set(0, o.y, 0); camera.position.setFromSphericalCoords(o.dist, o.phi, -0.22).add(controls.target); };
  controls.addEventListener("start", () => { goal = null; idle = 0; controls.autoRotate = false; if (opened) onGrab?.(); });
  // เส้นทางกล้องตามการเลื่อน: เห็นทั้งต้น > เข้าใกล้ของประดับ > ขึ้นไปหาหมวก > ถอยออกมาเห็นลานหิมะ
  let want = 0, went = 0, eco = false;
  const rest = () => {
    const o = overview(); if (!journey || went < 0.001) return o;
    const K = side?.() ? [[0, o.y, o.dist, o.phi], [0.4, o.y - 0.1, o.dist * 1.02, 1.5], [0.7, o.y, o.dist * 1.04, 1.36], [1, o.y + 0.1, o.dist * 1.06, 1.26]] : [[0, o.y, o.dist, o.phi], [0.32, 3, 7.2, 1.42], [0.64, 5.2, 5.8, 1.5], [1, 3.1, 9.8, 1.36]]; let i = 0; while (i < 2 && went > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], x = clamp((went - a[0]) / (b[0] - a[0])), s = x * x * (3 - 2 * x), at = (k) => a[k] + (b[k] - a[k]) * s; return { y: at(1), dist: at(2), phi: at(3) };
  };
  function select(i) {
    if (selected >= 0) items[selected].big = 1; selected = i; idle = 0; controls.autoRotate = false;
    if (i < 0) { goal = rest(); turning = -1; return; }
    const o = items[i]; o.big = 1.18; wishes[i].lazy?.(); turning = i;
    goal = { y: o.y - 0.3 * o.size, dist: o.r + Math.max(2.1, 3.7 * o.size) * Math.max(1, 0.8 / (free() / H)) * (embed ? 1.35 : 1), phi: 1.5 };
  }
  let mine = 0;
  function add(w) { // แขวนชิ้นใหม่ระหว่างเปิดหน้าอยู่ ของตัวเองให้อยู่ด้านหน้าและหมุนไปหา
    const i = items.length, y = w.blank ? yA + (yB - yA) * ((i * 0.7548776662) % 1) ** 1.6 : [3.3, 2.5, 4.0][mine % 3], theta = w.blank ? i * 2.399963 + 0.7 : controls.getAzimuthalAngle() - tree.rotation.y + mine++ * 0.9;
    wishes.push(w); const o = make(w, i, y, theta); o.fall = calm ? 0 : 2.6; o.hang.scale.setScalar(0.001);
    if (!w.blank) items.forEach((p, k) => { if (wishes[k].blank && p.hang.position.distanceTo(o.hang.position) < 0.75 * size) p.hang.visible = false; });
    items.push(o); if (!w.blank) { cards.at(-1).emissiveIntensity = 0.22 + 0.2 * lamp.value; select(i); } return i;
  }
  // แตะใกล้ๆ ก็พอ เลือกชิ้นที่หันหาเราและใกล้นิ้วที่สุด
  let down = null; canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY, e.pointerId]; });
  const hit = (e) => {
    const b = canvas.getBoundingClientRect(); let best = -1, near = Infinity;
    items.forEach((o, i) => {
      if (!o.born || wishes[i].blank) return; o.hang.getWorldPosition(v); const a = o.theta + tree.rotation.y; if ((camera.position.x - v.x) * Math.sin(a) + (camera.position.z - v.z) * Math.cos(a) < 0.15) return;
      const dist = camera.position.distanceTo(v), px = (o.size * 0.42 * H) / (dist * 2 * Math.tan((camera.fov * Math.PI) / 360)); v.y -= (i === star ? 0.3 : 0.2) * o.size; v.project(camera);
      const d = Math.hypot(((v.x + 1) / 2) * W + b.left - e.clientX, ((1 - v.y) / 2) * H + b.top - e.clientY); if (d < Math.max(24, px) && d + dist * 4 < near) { near = d + dist * 4; best = i; }
    }); return best;
  };
  canvas.addEventListener("pointerup", (e) => { if (!opened || !down || down[2] !== e.pointerId || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) return; const i = hit(e); if (i >= 0) onPick(i); });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) canvas.style.cursor = opened && hit(e) >= 0 ? "pointer" : "grab"; });

  function resize() { W = host.clientWidth || 1; H = host.clientHeight || 1; renderer.setSize(W, H); camera.aspect = W / H; if (journey) camera.fov = clamp((Math.atan(Math.max(needed(), (wide * H) / free()) / 23.4) * 360) / Math.PI, 46, 62); if (side) camera.setViewOffset(W, H, (W - free()) / 2, 0, W, H); camera.updateProjectionMatrix(); fairyU.px.value = (H * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360)) * 1.6; if (selected < 0) goal = rest(); }
  host.prepend(canvas); let seen = true; new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(host); resize(); place(); new ResizeObserver(resize).observe(host); applyTime(); setInterval(applyTime, 60000);

  const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // เด้งนิดๆ ตอนโผล่
  let last = performance.now(), slow = 0, frames = 0, age = 0, drawn = 0, step = 0;
  function frame(ms) {
    if (off) return; requestAnimationFrame(frame); if (document.hidden || !seen || paused) { last = ms; return; } // เลื่อนพ้นจอแล้วไม่ต้องวาด
    if (eco && ms - last < 45) return; // กำลังพิมพ์อยู่ วาดห่างลงให้แป้นพิมพ์ลื่น
    const raw = Math.max(0, ms - last) / 1000, dt = Math.min(raw, 0.05); last = ms; time.value += dt;
    if (++frames > 20 && frames < 140 && !eco) { slow += raw > 0.03; if (frames === 139 && slow > 60 && ratio > 1) { ratio = 1; renderer.setPixelRatio(1); resize(); } } // เครื่องช้าให้ลดความละเอียดเอง
    if (onSlow && step < 2 && frames > 3 && raw < 1.5 && !eco) { // วัดเป็นวินาที เครื่องยิ่งช้ายิ่งต้องรู้ผลเร็ว: 3 วิแรกลดความละเอียด อีก 5 วิยังไม่ไหวก็เลิกใช้ 3D
      age += raw; drawn++;
      if (!step && age > 3) { if (drawn / age < 26 && ratio > 1) { ratio = 1; renderer.setPixelRatio(1); resize(); } step = 1; age = drawn = 0; }
      else if (step && age > 5) { step = 2; if (drawn / age < 15) { off = true; canvas.remove(); renderer.dispose(); onSlow(); return; } }
    }
    const ease = calm ? 1 : 1 - Math.exp(-dt * 3.4);
    if (opened) {
      const t = calm ? 99 : (ms - t0) / 1000, g = clamp(t / 1.5); tree.scale.setScalar(Math.max(0.001, back(g)));
      items.forEach((o, i) => { const q = i === star ? clamp((t - 3.6) / 0.9) : clamp((t - 1.2 - Math.min(i * 0.06, 2.4) * (n > 40 ? 40 / n : 1)) / 0.55); o.born = q; const s = o.hang.scale.x + (o.size * o.big * back(q) - o.hang.scale.x) * (q < 1 ? 1 : ease); o.hang.scale.setScalar(Math.max(0.001, s)); if (o.fall > 0.002) { o.fall -= o.fall * ease; o.hang.position.y = o.y + o.fall; renderer.shadowMap.needsUpdate = true; } if (!calm) o.sway.rotation.z = Math.sin(time.value * 1.1 + i * 1.7) * 0.05; });
      for (const m of hearts) m.opacity = (0.55 + 0.45 * lamp.value) * (calm ? 0.85 : 0.72 + 0.28 * Math.sin(time.value * 2.1));
      if (t < 5) renderer.shadowMap.needsUpdate = true;
      if (turning >= 0) { const d = wrap(controls.getAzimuthalAngle() - items[turning].theta - tree.rotation.y); tree.rotation.y += d * ease; renderer.shadowMap.needsUpdate = true; if (Math.abs(d) < 0.002) turning = -1; }
      idle += dt; if (!calm && selected < 0 && idle > 5) controls.autoRotate = true;
    }
    let spin = 0;
    if (Math.abs(want - went) > 0.0003) { const d = (want - went) * (1 - Math.exp(-dt * 7)); went += d; if (selected < 0) { spin = d * TAU * 0.8; goal = rest(); idle = 0; controls.autoRotate = false; } }
    if (goal) {
      const e = spin ? 1 - Math.exp(-dt * 9) : ease; sph.setFromVector3(v.copy(camera.position).sub(controls.target)); controls.target.y += (goal.y - controls.target.y) * e; sph.radius += (goal.dist - sph.radius) * e; sph.phi += (goal.phi - sph.phi) * e; sph.theta += spin;
      camera.position.setFromSpherical(sph).add(controls.target); if (Math.abs(goal.dist - sph.radius) + Math.abs(goal.y - controls.target.y) < 0.004) goal = null;
    }
    controls.update(dt); fill.position.copy(camera.position).add(v.set(0, 0.8, 0));
    if (opened) stepLights(dt);
    for (const s of smoke) { const t = (s.userData.t = (s.userData.t + dt * 0.07) % 1); s.position.set(chimney.x + Math.sin(t * 5) * 0.3 + t * 1.3, chimney.y + t * 3.6, chimney.z); s.scale.setScalar(0.5 + t * 1.9); s.material.opacity = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.15)); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { select, add, glow: glowTo, scroll(p) { want = clamp(p); }, saver(on) { eco = on; }, refit: resize, pause(on) { paused = on; if (!on) { applyTime(); select(-1); } }, open() { opened = true; t0 = performance.now(); tree.visible = true; if (light !== null) glowTo(light, 1.3); }, stats: () => ({ ...renderer.info.render, ratio, tree: tree.rotation.y, az: controls.getAzimuthalAngle(), selected, went, on: fairyU.on.value, crown: fl.crown, fov: camera.fov, dist: controls.getDistance(), hatPx: Math.round(((1 - v.set(0, 6.6, 0).project(camera).y) / 2) * H) }), setHour(h) { hour = h; applyTime(); } };
}
