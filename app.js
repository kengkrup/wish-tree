const $ = (s, root = document) => root.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const newId = () => crypto.randomUUID ? crypto.randomUUID() // เบราว์เซอร์เก่าไม่มี randomUUID
  : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
const ERRORS = {
  BAD_CODE: "ลิงก์หรือรหัสไม่ถูกต้อง ลองเปิดจากลิงก์เต็มที่ได้รับอีกครั้ง",
  CLOSED: "ปิดรับคำอวยพรแล้ว ขอบคุณที่ตั้งใจเขียนให้บัณฑิตนะ",
  EARLY: "ส่งได้เมื่อถึงเวลาเปิดของขวัญ",
  BAD_TEXT: "กรอกชื่อไม่เกิน 40 ตัวอักษร และข้อความไม่เกิน 1,000 ตัวอักษร",
  BAD_PHOTO: "รูปนี้ใช้ไม่ได้ ลองเลือกรูปอื่น",
  FULL: "พื้นที่เก็บคำอวยพรเต็มแล้ว แจ้งคนดูแลเว็บให้ช่วยหน่อยนะ",
  NO_CONFIG: "เว็บยังไม่ได้เชื่อมฐานข้อมูล ใส่ค่าใน config.js ก่อน",
};
async function rpc(name, args = {}) {
  const { url, key } = window.CONFIG;
  if (!url || !key) throw new Error(ERRORS.NO_CONFIG);
  let res;
  try {
    res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify(args),
    });
  } catch { throw new Error("เชื่อมต่อไม่ได้ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง"); }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) throw new Error(ERRORS[data?.message] || "ระบบขัดข้อง ลองอีกครั้งในอีกสักครู่");
  return data;
}
const hashParam = (k) => new URLSearchParams(location.hash.slice(1)).get(k);

// นับถอยหลังตามเวลาเซิร์ฟเวอร์ ไม่ใช่นาฬิกาเครื่อง
function countdown(node, now, deadline, prefix, onEnd) {
  const offset = new Date(now) - Date.now(), end = +new Date(deadline);
  const tick = () => {
    const s = Math.ceil((end - Date.now() - offset) / 1000);
    if (s <= 0) { clearInterval(t); onEnd(); return; }
    const p = (n) => String(n).padStart(2, "0"), d = Math.floor(s / 86400);
    node.textContent = `${prefix} ${d ? d + " วัน " : ""}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  };
  const t = setInterval(tick, 1000); tick();
}

const CAP = `<path d="M-24 6v17q24 14 48 0V6z" fill="#0d1730"/><path d="M0-17 46 2 0 21-46 2z" fill="#3d5591" stroke="#e5b04a" stroke-width="1.5"/><path d="M0 2 33 9v20" fill="none" stroke="#e5b04a" stroke-width="2.5"/><path d="M29 28h8l2 15H27z" fill="#e5b04a"/>`;
const TIERS = [[80, 210, 88], [145, 320, 128], [230, 435, 168]];
const halfWidth = (y) => Math.max(0, ...TIERS.map(([a, b, h]) => (y >= a && y <= b ? (h * (y - a)) / (b - a) : 0)));
function spots(n) { // ตำแหน่งคงที่ คำอวยพรใหม่จึงไม่ทำให้ของเดิมย้ายที่
  const out = [];
  for (let i = 1; out.length < n && i < 9000; i++) {
    const x = 32 + 336 * ((0.5 + i * 0.7548776662) % 1), y = 112 + 312 * ((0.5 + i * 0.569840291) % 1);
    if (Math.abs(x - 200) < halfWidth(y) - 15) out.push([x, y]);
  }
  return out;
}
const SVGNS = "http://www.w3.org/2000/svg";
const COLORS = ["#d63a53", "#e5b04a", "#f3f6fb", "#7fa6e8"];
function drawTree(svg, count) {
  svg.setAttribute("viewBox", "0 0 400 500");
  const n = Math.min(count, 400), r = Math.max(4.5, Math.min(12, 12 * Math.sqrt(32 / Math.max(n, 1))));
  svg.innerHTML = `<rect x="182" y="420" width="36" height="62" fill="#5a3b2e"/>` +
    [...TIERS].reverse().map(([a, b, h], i) => {
      let d = `M200 ${a} L${200 + h} ${b}`; const step = (2 * h) / 6;
      for (let k = 1; k <= 6; k++) d += ` q${-step / 2} 17 ${-step} 0`;
      return `<path d="${d}Z" fill="${["#185740", "#1f6b4f", "#29805f"][i]}"/>`;
    }).join("") + `<g transform="translate(200 66) rotate(-6)">${CAP}</g>`;
  return spots(n).map(([x, y], i) => {
    const at = document.createElementNS(SVGNS, "g"), g = document.createElementNS(SVGNS, "g");
    at.setAttribute("transform", `translate(${x} ${y})`); g.setAttribute("class", "orn");
    g.innerHTML = `<rect x="${-r / 4}" y="${-r * 1.3}" width="${r / 2}" height="${r / 2}" fill="#e5b04a"/><circle class="ball" r="${r}" fill="${COLORS[i % 4]}"/><circle cx="${-r / 3}" cy="${-r / 3}" r="${r / 4}" fill="#fff" opacity=".75"/>`;
    at.append(g); svg.append(at); return g;
  });
}
function snow(canvas) {
  const c = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, v: 0.0004 + Math.random() * 0.0008 }));
  const frame = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c.clearRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.7)";
    for (const f of flakes) {
      f.y = (f.y + f.v) % 1;
      c.beginPath(); c.arc(f.x * w + Math.sin(f.y * 12 + f.r * 9) * 12, f.y * h, f.r, 0, 7); c.fill();
    }
    if (!still) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
async function shrinkPhoto(file) { // คืนรูปเต็มและรูปย่อสี่เหลี่ยมจัตุรัส
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const [max, q] of [[1280, 0.82], [1280, 0.65], [960, 0.65], [720, 0.55]]) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = el("canvas", { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", q);
      if (data.length > 500000) continue;
      const t = el("canvas", { width: 224, height: 224 }), a = Math.min(img.naturalWidth, img.naturalHeight), y = t.getContext("2d");
      y.fillStyle = "#fff"; y.fillRect(0, 0, 224, 224); y.drawImage(img, (img.naturalWidth - a) / 2, (img.naturalHeight - a) / 2, a, a, 0, 0, 224, 224);
      return { full: data, thumb: [0.72, 0.5, 0.3].map((k) => t.toDataURL("image/jpeg", k)).find((s) => s.length <= 40000) || null };
    }
    throw 0;
  } catch { throw new Error("เปิดรูปนี้ไม่ได้ ลองใช้รูป JPG หรือ PNG"); }
  finally { URL.revokeObjectURL(url); }
}
