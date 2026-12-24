const $ = (id) => document.getElementById(id);
const video = $("film"), view = $("view"), stage = $("stage");
const img = (src) => {
  const a = new Image();
  a.src = src;
  return a;
};
const mall = img("office.webp"), poster = img("poster.jpg");
const buffer = document.createElement("canvas"), bc = buffer.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let bg = mall, ad = video, demo = true, edit = false, drag, fit = false, night = false, dark = 0;
let pts, center, ratio, scale, last = 0, flash = 0, change = 0, videoURL, photoURL;
const size = (w, h) => {
  if (!(w > 0 && h > 0)) return false;
  const set = (id, v, top) => {
    const e = $(id);
    e.min = Math.min(id === "w" ? 1 : 0.5, v);
    e.max = Math.max(top, v * 2);
    e.step = "any";
    e.value = v;
    e.setAttribute("value", v);
  };
  set("w", w, 6);
  set("h", h, 4);
  return true;
};
const query = new URLSearchParams(location.search);
let sized = size(Number(query.get("w")), Number(query.get("h")));
const target = [3, 2, 85], shown = [...target];
const fmt = (x) => x.toLocaleString("ru-RU");
export const aspect = () => ratio;
export const isVideo = () => ad === video;
export const isReady = () => bg.naturalWidth && (!isVideo() || video.readyState >= 2);
export function lock(value) {
  $("viewer").inert = value;
  $("reset").closest("aside").inert = value;
  $("upload").disabled = value;
  $("restore").disabled = value;
}
const bounded = (x, a, b) => Math.max(a, Math.min(x, b));
function controls() {
  ;
  ["w", "h", "l"].forEach((id, i) => {
    const t = $(id);
    target[i] = Number(t.value);
    if (i === 2) $("lv").textContent = fmt(target[i]) + " %";
    t.style.setProperty("--v", (t.value - t.min) / (t.max - t.min) * 100 + "%");
  });
  change = performance.now();
}
for (const id of ["w", "h", "l"]) $(id).oninput = controls;
function toggle(id, on) {
  $(id).setAttribute("aria-pressed", String(on));
}
function editing(on) {
  edit = on;
  toggle("edit", edit);
  $("edit").lastChild.textContent = on ? "Готово" : "Разместить";
  $("hint").textContent = on ? "Тяните за точки по углам, чтобы подогнать перспективу." : "Перетащите экран. Для подгонки углов нажмите «Разместить».";
  if (sized) $("hint").textContent += " Пропорции взяты из вашего расчёта, размер на фото подгоните ползунками.";
}
function assemble() {
  flash = performance.now();
}
function place() {
  ratio = bg === mall ? 1673 / 940 : bg.naturalWidth / bg.naturalHeight;
  stage.style.aspectRatio = String(ratio);
  stage.style.setProperty("--ratio", ratio);
  stage.style.maxWidth = bg === mall ? "none" : Math.max(180, innerHeight * 0.66 * ratio) + "px";
  center = bg === mall ? [0.501, 0.418] : [0.5, 0.5];
  pts = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const mw = Number($("w").max) + 0.4, mh = Number($("h").max) + 0.4;
  scale = bg === mall ? Math.min(1 / 11.3, 1 / mw, 1 / ratio / mh) : Math.min(1 / mw, 1 / ratio / mh);
  editing(bg !== mall);
  $("restore").hidden = bg === mall;
  assemble();
}
function points(values) {
  const p = pts.map(([x, y]) => [x * scale * values[0], y * scale * ratio * values[1]]);
  const c = center.map((v, i) => bounded(v, -Math.min(...p.map((a) => a[i])), 1 - Math.max(...p.map((a) => a[i]))));
  return p.map(([x, y]) => [x + c[0], y + c[1]]);
}
function pointer(e) {
  const r = view.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
}
function hit(x, y) {
  let p = points(shown);
  let i = edit ? p.findIndex(([a, b]) => Math.hypot((x - a) * view.clientWidth, (y - b) * view.clientHeight) < (matchMedia("(pointer:coarse)").matches ? 30 : 20)) : -1;
  if (i !== -1) return i;
  return p.every(([a, b], j) => {
    const [u, v] = p[(j + 1) % 4];
    return (u - a) * (y - b) - (v - b) * (x - a) >= 0;
  }) ? -1 : -2;
}
function start(e) {
  const [x, y] = pointer(e), i = hit(x, y);
  if (i === -2) return;
  const p = points(shown);
  drag = { x, y, i, pts: pts.map((a) => a.slice()), c: p[0].map((q, j) => q - pts[0][j] * shown[j] * scale * (j ? ratio : 1)) };
  view.setPointerCapture(e.pointerId);
}
view.onpointerdown = start;
view.addEventListener("touchstart", (e) => {
  const r = view.getBoundingClientRect(), t = e.touches[0];
  if (hit((t.clientX - r.left) / r.width, (t.clientY - r.top) / r.height) !== -2) e.preventDefault();
}, { passive: false });
view.onpointercancel = () => drag = null;
view.onlostpointercapture = () => drag = null;
view.onpointermove = (e) => {
  const [x, y] = pointer(e);
  if (!drag) {
    view.style.cursor = hit(x, y) === -2 ? "default" : "grab";
    return;
  }
  const { i, c } = drag, dx = x - drag.x, dy = y - drag.y;
  if (i < 0) {
    center = [c[0] + dx, c[1] + dy];
    return;
  }
  const test = drag.pts.map((a) => a.slice());
  test[i][0] += dx / (scale * shown[0]);
  test[i][1] += dy / (scale * shown[1] * ratio);
  if (test.every(([a, b], j) => {
    const [u, v] = test[(j + 1) % 4], [z, w] = test[(j + 2) % 4];
    return (u - a) * (w - b) - (v - b) * (z - a) > 0.03;
  }) && [0, 1].every((j) => Math.max(...test.map((a) => a[j])) - Math.min(...test.map((a) => a[j])) <= 1 / (scale * (j ? $("h").max * ratio : $("w").max)))) pts = test;
};
function path(c, p) {
  c.beginPath();
  p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
}
function project(c, p) {
  const [a, b, d, e] = p, W = buffer.width, H = buffer.height;
  if (a[1] === b[1] && a[0] === e[0] && b[0] === d[0] && d[1] === e[1]) {
    c.drawImage(buffer, a[0], a[1], b[0] - a[0], e[1] - a[1]);
    return;
  }
  const n = 6;
  function point(i, j) {
    let x = i / n, y = j / n;
    return [0, 1].map((k) => (1 - y) * (a[k] * (1 - x) + b[k] * x) + y * (e[k] * (1 - x) + d[k] * x));
  }
  function tri(i, j, O, X, Y, sign) {
    const A = (X[0] - O[0]) * sign * n / W, B = (X[1] - O[1]) * sign * n / W, C = (Y[0] - O[0]) * sign * n / H, D = (Y[1] - O[1]) * sign * n / H;
    const mid = O.map((v, k) => (v + X[k] + Y[k]) / 3);
    c.save();
    path(c, [O, X, Y].map((u) => u.map((v, k) => v + (v - mid[k]) * 1.9 / Math.max(1, Math.hypot(u[0] - mid[0], u[1] - mid[1])))));
    c.clip();
    c.transform(A, B, C, D, O[0] - (A * i * W + C * j * H) / n, O[1] - (B * i * W + D * j * H) / n);
    c.drawImage(buffer, 0, 0);
    c.restore();
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const X = point(i + 1, j), Y = point(i, j + 1);
    tri(i, j, point(i, j), X, Y, 1);
    tri(i + 1, j + 1, point(i + 1, j + 1), Y, X, -1);
  }
}
function content(w, h, l, t, exporting) {
  const a = ad === video && video.readyState < 2 ? poster : ad;
  const sw = a.videoWidth || a.naturalWidth, sh = a.videoHeight || a.naturalHeight;
  if (!sw || !sh) return false;
  if (buffer.width !== w || buffer.height !== h) {
    buffer.width = w;
    buffer.height = h;
  }
  bc.fillStyle = "#111b31";
  bc.fillRect(0, 0, w, h);
  const s = (fit ? Math.min : Math.max)(w / sw, h / sh);
  bc.drawImage(a, (w - sw * s) / 2, (h - sh * s) * (demo ? 0.36 : 0.5), sw * s, sh * s);
  bc.fillStyle = "rgba(6,12,25," + (1 - l / 100) * 0.91 + ")";
  bc.fillRect(0, 0, w, h);
  const ms = t - flash, delta = t - change;
  if (!exporting && !reduced && (ms < 1120 || delta < 430)) {
    const cols = ms < 1120 ? 40 : 18, rows = Math.max(5, Math.round(cols * h / w)), u = w / cols, v = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const k = (i * 43 + j * 17 + i * j * 7) % 97 / 97;
      const age = ms < 1120 ? ms - (i / cols * 0.52 + (1 - j / rows) * 0.25 + k * 0.23) * 900 : delta - (i / cols * 0.5 + k * 0.5) * 260;
      if (age < 0 && ms < 1120) bc.clearRect(i * u, j * v, u + 1, v + 1);
      else if (age >= 0 && age < 160) {
        bc.fillStyle = "rgba(145,247,255," + (1 - age / 160) * (ms < 1120 ? 0.8 : 0.32) + ")";
        bc.fillRect(i * u, j * v, u - 1, v - 1);
      }
    }
  }
  return true;
}
function roofSign(c, W, H, nightLevel) {
  const logo = $("mark");
  if (!logo.naturalWidth) return;
  c.save();
  c.translate(W * 0.5, H * 0.216);
  c.scale(H / 940, H / 940);
  c.fillStyle = "#283544";
  for (const x of [-103, -58, 7, 48]) c.fillRect(x, -61, 5, 62);
  c.fillRect(-120, -5, 194, 6);
  c.fillStyle = "#596579";
  c.fillRect(-120, -6, 194, 2);
  c.save();
  c.filter = "brightness(0.35)";
  for (let i = 5; i > 0; i--) c.drawImage(logo, -139 + i, -190 + i, 278, 179.54);
  c.restore();
  c.shadowColor = nightLevel > 0.5 ? "#52dcff" : "#18314b88";
  c.shadowBlur = W * (2e-3 + nightLevel * 9e-3);
  c.drawImage(logo, -139, -190, 278, 179.54);
  c.restore();
}
function stamp(c, W, H) {
  const unit = Math.min(W / 1e3, H / 540);
  c.save();
  c.translate(W - unit * 232, H - unit * 76);
  c.scale(unit, unit);
  c.fillStyle = "#10213cd9";
  c.fillRect(0, 0, 214, 58);
  c.drawImage($("mark"), 7, 6, 71, 46);
  c.fillStyle = "white";
  c.font = "bold 12px Arial";
  c.fillText("LED MEDIA GROUP", 87, 33);
  c.restore();
}
export function paint(canvas, t, exporting = true) {
  const c = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  if (!bg.naturalWidth) return;
  const val = exporting ? target : shown;
  const p = points(val).map(([x, y]) => [x * W, y * H]);
  const intensity = exporting ? Number(night) : dark;
  c.drawImage(bg, 0, 0, W, H);
  c.fillStyle = "rgba(5,13,48," + intensity * 0.79 + ")";
  c.fillRect(0, 0, W, H);
  if (bg === mall) roofSign(c, W, H, intensity);
  const mid = p.reduce(([x, y], [a, b]) => [x + a / 4, y + b / 4], [0, 0]);
  const size2 = Math.max(...p.map(([x, y]) => Math.hypot(x - mid[0], y - mid[1])));
  if (intensity > 0.01) {
    c.save();
    c.globalAlpha = intensity * val[2] / 100;
    c.globalCompositeOperation = "screen";
    const g = c.createRadialGradient(...mid, 0, ...mid, size2 * 1.68);
    g.addColorStop(0, "#e6faff");
    g.addColorStop(0.51, "#50cfff88");
    g.addColorStop(0.73, "#b45bfb38");
    g.addColorStop(1, "#36baff00");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  const sw = Math.max(64, Math.round(Math.min(W * 1.1, scale * val[0] * W * 1.35))), sh = Math.max(32, Math.round(sw * val[1] / val[0]));
  if (content(sw, sh, val[2], t, exporting)) {
    c.save();
    path(c, p);
    c.strokeStyle = "#152033";
    c.lineWidth = Math.max(2, W * 6e-3);
    c.shadowColor = intensity > 0.5 ? "#56dfff" : "#0e1844a0";
    c.shadowBlur = W * 0.012;
    c.stroke();
    c.shadowBlur = 0;
    c.clip();
    project(c, p);
    c.restore();
  }
  if (exporting) stamp(c, W, H);
  else if (edit) {
    path(c, p);
    c.strokeStyle = "#50fbff";
    c.lineWidth = 2;
    c.stroke();
    for (let [x, y] of p) {
      c.beginPath();
      c.arc(x, y, 8 * W / view.clientWidth, 0, Math.PI * 2);
      c.fillStyle = "#51fbff";
      c.fill();
      c.strokeStyle = "#192342";
      c.stroke();
    }
  }
}
function loop(t) {
  requestAnimationFrame(loop);
  if (document.hidden || t - last < 31) return;
  last = t;
  for (let i = 0; i < 3; i++) {
    shown[i] += (target[i] - shown[i]) * (reduced ? 1 : 0.35);
    if (Math.abs(target[i] - shown[i]) < 1e-3) shown[i] = target[i];
  }
  dark += (Number(night) - dark) * 0.2;
  const factor = Math.min(2, devicePixelRatio, 1800 / Math.max(1, view.clientWidth, view.clientHeight));
  const W = Math.round(view.clientWidth * factor), H = Math.round(view.clientHeight * factor);
  if (!W || !H) return;
  if (view.width !== W || view.height !== H) {
    view.width = W;
    view.height = H;
  }
  paint(view, t, false);
}
const thumbs = [...document.querySelectorAll(".thumb")];
function mark(a) {
  thumbs.forEach((b) => b.classList.toggle("chosen", b === a));
  assemble();
}
function release() {
  if (videoURL) {
    URL.revokeObjectURL(videoURL);
    videoURL = null;
  }
}
function play() {
  video.muted = true;
  video.play().then(() => $("play").hidden = true).catch(() => {
    $("play").hidden = ad !== video;
  });
}
function select(src, button) {
  video.pause();
  $("play").hidden = true;
  release();
  demo = src === "demo.mp4";
  if (demo || src.startsWith("blob:")) {
    ad = video;
    if (!demo) videoURL = src;
    video.src = src;
    play();
  } else ad = img(src);
  mark(button);
}
video.onerror = () => {
  if (!demo) {
    alert("Браузер не открыл видео. Попробуйте MP4 H.264.");
    thumbs[0].click();
  } else $("status").textContent = "Видео недоступно. Выберите другую рекламу.";
};
thumbs.forEach((b, i) => {
  b.style.backgroundImage = "url(" + (i ? b.dataset.src : "poster.jpg") + ")";
  b.onclick = () => {
    select(b.dataset.src, b);
    adset(false);
  };
});
$("play").onclick = play;
$("upload").onclick = () => $("photo").click();
$("own").onclick = () => $("ad").click();
for (const id of ["photo", "ad"]) $(id).onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const url = URL.createObjectURL(file);
  if (id === "ad" && file.type.startsWith("video/")) {
    select(url);
    adset(true);
    return;
  }
  try {
    const a = img(url);
    await a.decode();
    if (id === "photo") {
      if (photoURL) URL.revokeObjectURL(photoURL);
      photoURL = url;
      bg = a;
      place();
      asked(true);
    } else {
      release();
      video.pause();
      $("play").hidden = true;
      demo = false;
      ad = a;
      mark();
      URL.revokeObjectURL(url);
      adset(true);
    }
  } catch (e2) {
    URL.revokeObjectURL(url);
    alert("Файл не открылся. Попробуйте JPG, PNG или MP4.");
  }
};
$("restore").onclick = () => {
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = null;
  bg = mall;
  place();
  asked(false);
};
function adset(done) {
  $("askad").classList.toggle("done", done);
  $("own").lastChild.textContent = done ? "Заменить ролик" : "Поставьте свой ролик";
}
function asked(done) {
  $("ask").classList.toggle("done", done);
  $("upload").lastChild.textContent = done ? "Заменить фото" : "Загрузить фото здания";
}
window.usePhoto = (f) => $("photo").onchange({ target: { files: [f], value: "" } });
window.setSize = (w, h) => {
  const was = $("w").max + "x" + $("h").max;
  if (!size(w, h)) return;
  sized = true;
  controls();
  if (was !== $("w").max + "x" + $("h").max) place();
};
$("night").onclick = () => toggle("night", night = !night);
$("edit").onclick = () => editing(!edit);
$("fit").onclick = () => {
  toggle("fit", fit = !fit);
  $("fit").textContent = fit ? "Заполнить" : "Весь кадр";
};
$("replay").onclick = assemble;
$("expand").onclick = () => {
  const on = $("viewer").classList.toggle("full");
  $("expand").setAttribute("aria-label", on ? "Свернуть" : "Развернуть");
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("viewer").classList.remove("full");
});
$("reset").onclick = () => {
  for (const id of ["w", "h", "l"]) $(id).value = $(id).defaultValue;
  if (night) $("night").click();
  if (fit) $("fit").click();
  $("restore").click();
  thumbs[0].click();
  controls();
};
place();
controls();
thumbs[0].click();
requestAnimationFrame(loop);
{
  const on = (id) => $(id).getAttribute("aria-pressed") === "true", sync = () => {
    $("s_night").value = on("night") ? "1" : "0";
    $("s_fit").value = on("fit") ? "1" : "0";
    const n = thumbs.findIndex((b) => b.classList.contains("chosen")), o = $("s_ad").options[2];
    o.hidden = o.disabled = n >= 0;
    $("s_ad").value = n < 0 ? "own" : String(n);
  };
  $("s_ad").onchange = (e) => {
    const b = thumbs[e.target.value];
    if (b) b.click();
  };
  for (const id of ["night", "fit"]) $("s_" + id).onchange = (e) => {
    if (on(id) !== (e.target.value === "1")) $(id).click();
  };
  const m = new MutationObserver(sync);
  for (const e of [$("night"), $("fit"), ...thumbs]) m.observe(e, { attributes: true });
  sync();
}
