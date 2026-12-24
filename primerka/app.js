import "./icons.js";
import { aspect, isReady, isVideo, lock, paint } from "./scene.js";
const $ = (id) => document.getElementById(id);
const modal = $("modal"), status = $("status");
function show(title, lines, mode = "") {
  $("heading").textContent = title;
  $("details").replaceChildren();
  for (const line of lines) {
    const p = document.createElement("p");
    p.textContent = line;
    $("details").append(p);
  }
  $("snapshot").hidden = mode !== "photo";
  $("clip").hidden = mode !== "clip";
  if (mode !== "clip") $("clip").pause();
  $("saveImage").textContent = mode === "clip" ? "Сохранить видео" : "Открыть меню сохранения";
  $("saveImage").hidden = true;
  $("sharing").hidden = mode !== "share";
  if (!modal.open) modal.showModal();
}
$("close").onclick = () => modal.close();
modal.addEventListener("close", () => $("clip").pause());
const touch = navigator.maxTouchPoints > 0;
let imageUrl;
function previewImage(file) {
  var _a;
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = URL.createObjectURL(file);
  $("snapshot").src = imageUrl;
  show("Сохранить фото", ["Нажмите и удерживайте изображение, затем выберите сохранение. На iPhone можно также выбрать «Сохранить изображение» в системном меню."], "photo");
  const data = { files: [file] };
  if (navigator.share && ((_a = navigator.canShare) == null ? void 0 : _a.call(navigator, data))) {
    $("saveImage").hidden = false;
    $("saveImage").onclick = async () => {
      try {
        await navigator.share(data);
      } catch (e) {
        if (e.name !== "AbortError") $("details").textContent = "Нажмите и удерживайте фото для сохранения.";
      }
    };
  }
  status.textContent = "";
}
// Видео на телефоне: ссылка на скачивание там открывает пустой плеер, поэтому показываем ролик и системное меню
let clipUrl;
function previewVideo(file) {
  const clip = $("clip"), data = { files: [file] };
  const can = !!(navigator.share && navigator.canShare && navigator.canShare(data));
  const site = "Откройте сайт led-media-group.github.io в Safari или Chrome и запишите ролик ещё раз.";
  show("Сохранить видео", [can ? "Нажмите «Сохранить видео» и в меню выберите «Сохранить видео» или «Сохранить в Файлы». Оттуда же ролик можно отправить." : "Этот браузер не даёт сохранить ролик. " + site], "clip");
  clip.onerror = () => {
    $("details").textContent = "Ролик не удалось записать в этом браузере. " + site;
    clip.hidden = true;
    $("saveImage").hidden = true;
  };
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = URL.createObjectURL(file);
  clip.src = clipUrl;
  clip.play().catch(() => {
  });
  if (can) {
    $("saveImage").hidden = false;
    $("saveImage").onclick = async () => {
      try {
        await navigator.share(data);
      } catch (e) {
        if (e.name !== "AbortError") $("details").textContent = "Меню сохранения не открылось. " + site;
      }
    };
  }
  status.textContent = "";
}
const preview = (file) => file.type.startsWith("video") ? previewVideo(file) : previewImage(file);
function output(video) {
  const surface = document.createElement("canvas"), r = aspect();
  const length = video ? matchMedia("(pointer:coarse)").matches ? 1280 : 1920 : 2880;
  surface.width = Math.max(2, Math.round(length * Math.min(1, r) / 2) * 2);
  surface.height = Math.max(2, Math.round(length * Math.min(1, 1 / r) / 2) * 2);
  paint(surface, performance.now());
  return surface;
}
function photo() {
  return new Promise((resolve, reject) => output(false).toBlob((b) => b ? resolve(new File([b], "LED-Media-Group.jpg", { type: b.type })) : reject(Error("Не удалось сохранить фото.")), "image/jpeg", 0.97));
}
async function record() {
  const canvas = output(true);
  if (!canvas.captureStream || !window.MediaRecorder) throw Error("Запись недоступна в этом браузере. Откройте ссылку в актуальном Safari или Chrome.");
  if (isVideo()) await $("film").play();
  const stream = canvas.captureStream(25);
  let recorder;
  const large = Math.ceil(canvas.width / 16) * Math.ceil(canvas.height / 16) > 3600;
  for (const mimeType of [...large ? ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.4D0028", "video/mp4;codecs=avc1.42E028"] : ["video/mp4;codecs=avc1.42E01F"], "video/mp4", "video/webm;codecs=vp8", "video/webm", ""]) {
    if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) continue;
    try {
      recorder = new MediaRecorder(stream, { ...mimeType ? { mimeType } : {}, videoBitsPerSecond: 65e5 });
      break;
    } catch (e) {
    }
  }
  try {
    if (!recorder) throw Error("Нет доступного формата записи.");
    return await new Promise((resolve, reject) => {
      const chunks = [];
      let start = performance.now(), timer;
      const cancel = () => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", hidden);
      };
      function hidden() {
        if (document.hidden) {
          cancel();
          reject(Error("Запись прервана. Оставьте страницу открытой на 8 секунд."));
          if (recorder.state !== "inactive") recorder.stop();
        }
      }
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        cancel();
        reject(Error("Ошибка видеозаписи. Попробуйте другой браузер."));
      };
      recorder.onstop = () => {
        cancel();
        if (!chunks.length || performance.now() - start < 5e3) return reject(Error("Не удалось записать ролик."));
        const type = (chunks[0].type || recorder.mimeType).split(";")[0];
        resolve(new File(chunks, ["LED-Media-Group.", type.includes("mp4") ? "mp4" : "webm"].join(""), { type }));
      };
      recorder.start();
      document.addEventListener("visibilitychange", hidden);
      timer = setInterval(() => {
        const t = performance.now(), dt = t - start;
        try {
          paint(canvas, t);
        } catch (e) {
          cancel();
          reject(Error("Ошибка при записи кадра."));
          recorder.stop();
          return;
        }
        status.textContent = "Идёт запись · " + Math.min(8, Math.floor(dt / 1e3)) + " из 8 с";
        if (dt >= 8e3) {
          cancel();
          recorder.stop();
        }
      }, 40);
    });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
function download(file) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
  status.textContent = "Файл подготовлен · " + file.name;
}
let pending;
function clearPending() {
  pending = null;
  $("share").lastChild.textContent = "Поделиться";
}
async function send(file) {
  var _a;
  clearPending();
  if (navigator.maxTouchPoints > 0 && navigator.share && ((_a = navigator.canShare) == null ? void 0 : _a.call(navigator, { files: [file] }))) {
    try {
      await navigator.share({ files: [file], title: "Примерка LED Media Group" });
      status.textContent = "Меню отправки закрыто.";
      return;
    } catch (e) {
      if (e.name === "AbortError") {
        status.textContent = "Отправка отменена.";
        return;
      }
    }
  }
  touch ? preview(file) : download(file);
}
async function prepare(video, share) {
  var _a;
  modal.close();
  clearPending();
  if (!isReady()) {
    status.textContent = "Дождитесь загрузки фото или включите видео.";
    return;
  }
  lock(true);
  const buttons = ["jpg", "movie", "share"].map($);
  buttons.forEach((b) => b.disabled = true);
  status.textContent = video ? "Запись · оставьте страницу открытой на 8 с" : "Подготовка фото…";
  try {
    const file = await (video ? record() : photo());
    if (touch && !share) {
      preview(file);
      return;
    }
    if (share && navigator.maxTouchPoints > 0 && ((_a = navigator.canShare) == null ? void 0 : _a.call(navigator, { files: [file] }))) {
      pending = file;
      $("share").lastChild.textContent = "Отправить файл";
      status.textContent = "Готово. Нажмите «Отправить файл» для выбора приложения.";
    } else touch ? preview(file) : download(file);
  } catch (e) {
    status.textContent = e.message || "Ошибка сохранения.";
  } finally {
    buttons.forEach((b) => b.disabled = false);
    lock(false);
  }
}
$("jpg").onclick = () => prepare(false, false);
$("movie").onclick = () => prepare(true, false);
$("share").onclick = () => pending ? send(pending) : show("Поделиться", ["Выберите файл. На компьютере он скачается автоматически."], "share");
$("sharePhoto").onclick = () => prepare(false, true);
$("shareMovie").onclick = () => prepare(true, true);
for (const event of ["pointerdown", "input", "change"]) document.addEventListener(event, (e) => {
  if (pending && !$("share").contains(e.target)) {
    clearPending();
    status.textContent = "";
  }
});
