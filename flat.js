// ฉาก 2D ของหน้าอวยพร ขึ้นก่อนทันทีระหว่างรอ 3D และใช้แทนเมื่อเครื่องหรือเน็ตไม่ไหว
// ใช้ของร่วมจาก app.js: el, spots, halfWidth, TIERS, CAP, COLORS, SVGNS
const FLAT_SKY = [ // ชม. ฟ้าบน ขอบฟ้า ภูเขา เนินไกล พื้นหิมะ ดาว กลางฟ้า
  [0, "#0b1534", "#34487f", "#2a3a69", "#465a92", "#93a6d3", 1, "#1d2c5c"],
  [4.9, "#0e1a3d", "#3d5088", "#2d3d6d", "#4a5e95", "#97a9d5", 0.95, "#243467"],
  [5.7, "#26336f", "#cf7d98", "#4f4a86", "#7f75ab", "#b9aed6", 0.5, "#7a5aa0"],
  [6.3, "#4766b4", "#ffa97c", "#8a7cb0", "#c09dbb", "#e8cfdc", 0.06, "#ea8fa0"],
  [6.9, "#6f9fe2", "#ffd3a6", "#a9a9d0", "#dcc6d3", "#f8e8e4", 0, "#f6c3bd"],
  [8.5, "#86b5ea", "#fbeadb", "#a9c0de", "#d2e0f1", "#f7faff", 0, "#c6d2e4"],
  [12, "#6ea9e8", "#dcecfb", "#9dbbe0", "#cbdff4", "#ffffff", 0, "#a9ccf3"],
  [15.5, "#7badde", "#f6e8d0", "#a4b6d3", "#d5dcea", "#fbf8f4", 0, "#bdcddd"],
  [16.6, "#6695da", "#ffd596", "#a3a3cc", "#dcc7c8", "#fdeedd", 0, "#f5d3b4"],
  [17.4, "#5069bd", "#ff9c58", "#8a72ae", "#c793a4", "#f3cfc4", 0, "#ee8487"],
  [18, "#343b84", "#f0677c", "#60508f", "#91719f", "#cfa6c2", 0.12, "#ad56a0"],
  [18.5, "#1d275e", "#84518f", "#3d3d78", "#66609a", "#a79dca", 0.55, "#4f4587"],
  [19.2, "#0b1534", "#34487f", "#2a3a69", "#465a92", "#93a6d3", 1, "#1d2c5c"],
  [24, "#0b1534", "#34487f", "#2a3a69", "#465a92", "#93a6d3", 1, "#1d2c5c"],
];
// สีกระจกของการ์ดตามเวลา: ชม. แดง เขียว น้ำเงิน ความทึบ (ช่วง 6.7-17.15 เป็นกระจกสว่างตัวอักษรเข้ม)
const GLASS = [[0, 14, 25, 54, 0.56], [4.9, 18, 27, 62, 0.56], [5.7, 52, 34, 84, 0.6], [6.7, 88, 42, 76, 0.68], [6.7, 255, 228, 214, 0.62], [8.2, 255, 255, 255, 0.56], [15.5, 255, 255, 255, 0.56], [17.15, 255, 222, 188, 0.64], [17.15, 92, 42, 56, 0.68], [18, 70, 30, 76, 0.64], [18.6, 36, 30, 80, 0.58], [19.2, 14, 25, 54, 0.56], [24, 14, 25, 54, 0.56]];
const mixHex = (a, b, t) => "#" + [1, 3, 5].map((i) => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, "0"); }).join("");
const svgText = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function flatScene(host, hour) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, box = el("div", { className: "flat2" }), flakes = el("canvas", { className: "snow" });
  const pine = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-60 17-30H9L24 0H-24L-9-30H-17Z"/>`;
  const star = (i) => `<circle cx="${(((i * 0.7548776662) % 1) * 800).toFixed(1)}" cy="${(((i * 0.569840291) % 1) ** 1.3 * 330).toFixed(1)}" r="${0.7 + ((i * 7) % 5) * 0.25}"/>`;
  box.innerHTML = `<svg class="back" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g class="stars" fill="#fff">${Array.from({ length: 70 }, (_, i) => star(i + 1)).join("")}</g>
    <path class="mount" d="M0 440 90 350 150 395 250 300 330 380 400 330 480 395 580 290 670 385 730 345 800 400V600H0Z"/>
    <path d="M250 300l-34 32 20-4 14 12 12-10 24 6zM580 290l-32 35 18-5 16 12 12-12 22 8zM90 350l-22 22 16-2 10 8 18-6z" fill="#fff" opacity=".55"/>
    <path class="far" d="M0 455Q130 400 290 446T560 436T800 450V600H0Z"/>
    <g class="pines">${pine(40, 470, 1.1)}${pine(110, 474, 0.9)}${pine(202, 474, 1.15)}${pine(240, 480, 0.8)}${pine(276, 482, 1)}${pine(520, 482, 0.85)}${pine(650, 474, 1.1)}${pine(700, 474, 0.8)}${pine(768, 474, 1.2)}</g>
    <g transform="translate(538 424)"><path d="M0 24h66v40H0z" fill="#6b4634"/><path d="M-9 28 33-6 75 28z" fill="#8d5b43"/><path d="M-11 27 33-9 77 27l-4 4L33-1-7 31z" fill="#fff"/><path d="M47-6h10v14l-10-8z" fill="#5a3b2e"/><path class="lit" d="M11 36h16v14H11zM42 36h14v28H42z" fill="#ffd37a"/></g>
    <path class="near" d="M0 500Q190 455 400 488T800 482V600H0Z"/>
  </svg><svg class="tree2" viewBox="0 0 400 500" preserveAspectRatio="xMidYMax meet" role="img" aria-label="ต้นคริสต์มาสที่แขวนคำอวยพร"></svg>`;
  box.append(flakes); host.append(box);
  const tree = box.querySelector(".tree2"), mine = []; let total = 0, level = 1, was = 1, calmDown; // level = ไฟติดจากโคนถึงไหน 0-1

  const scallop = ([a, b, h], open) => { const s = h / 3; let d = open ? `M${200 + h} ${b}` : `M200 ${a} L${200 + h} ${b}`; for (let k = 0; k < 6; k++) d += ` q${-s / 2} 17 ${-s} 0`; return open ? d : d + "Z"; };
  const bulbs = ([a, b, h], k) => Math.round((h * k - 5) / 9), DIPS = [0.7, 0.78, 0.78], ALL = TIERS.reduce((s, t, i) => s + bulbs(t, DIPS[i]), 0);
  const strand = ([a, b, h], k, before) => { // สายทองพร้อมไฟดวงเล็ก
    const y = a + (b - a) * k, w = (h * (y - a)) / (b - a) - 5, dip = 20 + w * 0.12, p = (t) => [200 - w + 2 * w * t, y - 6 + 4 * dip * t * (1 - t)];
    const n = Math.round(w / 9), lights = Array.from({ length: n }, (_, i) => { const [x, v] = p((i + 0.5) / n), o = (before + i) / ALL, on = o < level, fresh = on && o >= was; return `<circle class="lamp${on ? "" : " out"}${fresh ? " fresh" : ""}" style="animation-delay:${fresh ? (0.8 + ((o - was) / Math.max(0.01, level - was)) * 1.8).toFixed(2) : ((i * 0.618) % 1) * -3}s" cx="${x.toFixed(1)}" cy="${v.toFixed(1)}" r="2.6" fill="${["#ffe7a8", "#ff9a86", "#ffe7a8", "#a9cbff"][i % 4]}"/>`; });
    return `<path d="M${200 - w} ${y - 6} Q200 ${y - 6 + 2 * dip} ${200 + w} ${y - 6}" fill="none" stroke="#e5b04a" stroke-width="2"/>${lights.join("")}`;
  };
  const place = (x, y, html, isNew) => {
    const at = document.createElementNS(SVGNS, "g"), g = document.createElementNS(SVGNS, "g");
    at.setAttribute("transform", `translate(${x} ${y})`); g.setAttribute("class", isNew ? "orn new" : "orn"); g.innerHTML = html; at.append(g); tree.append(at);
  };
  const OWN = [[200, 318], [142, 372], [258, 372], [200, 232], [96, 396], [304, 396]];
  const card = (w) => {
    const name = [...w.author], label = svgText(name.length > 9 ? name.slice(0, 8).join("") + "…" : w.author);
    return w.thumb ? `<g transform="rotate(-3)"><rect x="-25" y="-28" width="50" height="62" rx="2" fill="#fffdf8" stroke="#c9d3e6"/><image href="${svgText(w.thumb)}" x="-21" y="-24" width="42" height="42" preserveAspectRatio="xMidYMid slice"/><text y="29" text-anchor="middle" class="tag">${label}</text></g>`
      : `<rect x="-3" y="-19" width="6" height="6" fill="#e5b04a"/><circle r="14" fill="#d63a53"/><circle cx="-5" cy="-5" r="3.4" fill="#fff" opacity=".8"/><rect x="-26" y="17" width="52" height="17" rx="4" fill="#fffaf0" stroke="#e5b04a"/><text y="29" text-anchor="middle" class="tag">${label}</text>`;
  };
  function draw(fresh = 0, freshOwn = 0) {
    const rest = Math.max(0, Math.min(total - mine.length, 300)), r = Math.max(4, Math.min(10.5, 10.5 * Math.sqrt(34 / Math.max(rest, 1)))), used = OWN.slice(0, mine.length);
    tree.innerHTML = `<defs><linearGradient id="fa" x1="0" x2="1"><stop stop-color="#3a9a72"/><stop offset=".45" stop-color="#23775a"/><stop offset="1" stop-color="#124733"/></linearGradient><linearGradient id="fb" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#06231a" stop-opacity=".6"/><stop offset=".55" stop-color="#06231a" stop-opacity="0"/></linearGradient><radialGradient id="fg"><stop stop-color="#ffe9b0" stop-opacity=".85"/><stop offset="1" stop-color="#ffd37a" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="200" cy="484" rx="150" ry="13" fill="#1b2a52" opacity=".22"/><rect x="183" y="420" width="34" height="64" fill="#5a3b2e"/>` +
      [2, 1, 0].map((i) => `<path d="${scallop(TIERS[i])}" fill="url(#fa)"/>${i ? `<path d="${scallop(TIERS[i])}" fill="url(#fb)"/>` : ""}<path d="${scallop(TIERS[i], true)}" fill="none" stroke="#f6f9ff" stroke-width="6" stroke-linecap="round"/>${strand(TIERS[i], DIPS[i], TIERS.reduce((s, t, j) => s + (j > i ? bulbs(t, DIPS[j]) : 0), 0))}`).join("") +
      `<g opacity="${level >= 1 ? 1 : 0.25}"><circle class="glow" cx="200" cy="62" r="62" fill="url(#fg)"/></g><g transform="translate(200 66) rotate(-6)">${CAP}</g>
      <g transform="translate(78 446)"><path d="M0 0h50v38H0z" fill="#b3263e"/><path d="M20 0h10v38H20zM-3-6h56v10H-3z" fill="#e5b04a"/></g><g transform="translate(262 452)"><path d="M0 10h62v11H0z" fill="#3d5591"/><path d="M5-2h54v12H5z" fill="#b3263e"/><path d="M4 21h56v11H4z" fill="#e5b04a"/><path d="M8 12h50v6H8zM10 1h46v6H10zM9 23h48v6H9z" fill="#fff" opacity=".28"/></g>`;
    spots(rest).forEach(([x, y], i) => { if (!used.some(([a, b]) => Math.hypot(a - x, b - y) < 32)) place(x, y, `<rect x="${-r / 4}" y="${-r * 1.3}" width="${r / 2}" height="${r / 2}" fill="#e5b04a"/><circle r="${r}" fill="${COLORS[i % 4]}"/><circle cx="${-r / 3}" cy="${-r / 3}" r="${r / 4}" fill="#fff" opacity=".75"/>`, i >= rest - fresh); });
    mine.slice(-OWN.length).forEach((w, i, all) => place(...OWN[i], card(w), i >= all.length - freshOwn));
  }
  const setHour = (h) => {
    let i = 0; while (h >= FLAT_SKY[i + 1][0]) i++;
    const a = FLAT_SKY[i], b = FLAT_SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    ["--top", "--low", "--mount", "--far", "--near"].forEach((k, j) => host.style.setProperty(k, mixHex(a[j + 1], b[j + 1], t)));
    host.style.setProperty("--stars", a[6] + (b[6] - a[6]) * t); host.style.setProperty("--mid", mixHex(a[7], b[7], t)); document.body.classList.toggle("day", h > 6.7 && h < 17.15);
    let g = 0; while (h >= GLASS[g + 1][0] && g < GLASS.length - 2) g++;
    const m = GLASS[g], n = GLASS[g + 1], u = (h - m[0]) / (n[0] - m[0] || 1), [r, gr, bl, al] = [1, 2, 3, 4].map((k) => +(m[k] + (n[k] - m[k]) * u).toFixed(k < 4 ? 0 : 3));
    for (const [k, v] of [["--g-tint", al], ["--g-over", 0.74], ["--g-solid", 0.96]]) document.body.style.setProperty(k, `rgb(${r} ${gr} ${bl} / ${v})`);
  };
  let falling = false;
  function snowfall() { // หยุดเองเมื่อฉาก 3D ขึ้นแทน
    if (falling) return; falling = true;
    const c = flakes.getContext("2d"), all = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 0.0004 + Math.random() * 0.0009 }));
    const step = () => {
      if (host.classList.contains("ready")) { falling = false; return; }
      const w = flakes.clientWidth, h = flakes.clientHeight; if (flakes.width !== w || flakes.height !== h) { flakes.width = w; flakes.height = h; }
      c.clearRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.85)";
      for (const f of all) { f.y = (f.y + f.v) % 1; c.beginPath(); c.arc(f.x * w + Math.sin(f.y * 12 + f.r * 9) * 12, f.y * h, f.r, 0, 7); c.fill(); }
      if (!calm) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  setHour(hour); draw(); snowfall();
  return { setHour, snowfall, light(x) { if (x === level) return; was = level; level = x; clearTimeout(calmDown); calmDown = setTimeout(() => { was = level; }, 3500); }, grow(count, more = 0) { total = count; draw(Math.max(0, more)); }, own(list) { mine.push(...list); draw(0, list.length); } };
}
