import { STUDIES } from "./studies.js";
import { branchById } from "./catalog.js";

// Realistic face (Google GNM Head): on by default; the seed picks the person.
const FACE_KEY = "muster.face.v1";
function faceSetting() {
  try { const f = JSON.parse(localStorage.getItem(FACE_KEY) || "null"); if (f && typeof f.real === "boolean") return f; } catch {}
  return { real: true, seed: 20261221 };
}
function saveFace(f) { try { localStorage.setItem(FACE_KEY, JSON.stringify(f)); } catch {} }

export function createViewer({ demo, notify, move }) {
  const $ = s => document.querySelector(s);
  const study = $("#uniform-study");
  const image = $("#study-image");
  const empty = $("#study-empty");
  const video = $("#study-video");
  const preview = $("#study-preview");
  const canvas = $("#study-model");
  const inspect = $("#inspect-model");
  const close = $("#close-model");
  const faceMode = $("#face-mode");
  const newFace = $("#new-face");
  let face = faceSetting(), headModule = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let automatic = !reduced.matches && !navigator.connection?.saveData;
  let visible = true, playing = false, timer, request = 0;
  let uniform, asset, stage, mannequin, outfit, modelRequest = 0;

  function playback(active) {
    playing = active;
    preview.setAttribute("aria-label", active ? "Pause uniform preview" : "Play uniform preview");
    preview.querySelector("use").setAttribute("href", active ? "#pause" : "#play");
    preview.querySelector("span").textContent = active ? "Pause" : "Play";
  }
  function stop() {
    clearTimeout(timer);
    request++;
    video.pause();
    video.hidden = true;
    playback(false);
  }
  function canPlay() {
    return !demo && asset?.film && canvas.hidden && visible && !document.hidden && !document.querySelector("dialog[open]");
  }
  async function play() {
    if (!canPlay() || playing) return;
    const id = ++request;
    if (!video.hasAttribute("src")) video.src = "studies/" + asset.film;
    playback(true);
    try {
      await video.play();
      if (request === id) video.hidden = false;
    } catch {
      if (request === id) stop();
    }
  }
  // Wait until browsing settles before fetching a film. Fast swipes load stills only.
  function sync() {
    clearTimeout(timer);
    if (!canPlay()) stop();
    else if (automatic && !playing) timer = setTimeout(play, 450);
  }
  preview.onclick = () => {
    clearTimeout(timer);
    if (playing) {
      automatic = false;
      stop();
    } else {
      automatic = !reduced.matches && !navigator.connection?.saveData;
      play();
    }
  };
  video.onerror = () => {
    if (!video.hasAttribute("src")) return;
    stop();
    preview.hidden = true;
    notify("Preview unavailable. Showing the portrait.");
  };
  image.onerror = () => {
    if (!uniform) return;
    if (!image.src.endsWith(".webp")) image.src = "thumbs/" + uniform.id + ".webp";
    else { image.hidden = true; empty.hidden = false; }
  };
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", () => {
    automatic = !reduced.matches && !navigator.connection?.saveData;
    stop();
    sync();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.45;
      sync();
    }, { threshold: 0.45 }).observe(study);
  }

  function hideModel() {
    modelRequest++;
    if (stage) stage.active = false;
    canvas.hidden = close.hidden = faceMode.hidden = newFace.hidden = true;
    inspect.textContent = "Inspect in 3D";
    inspect.disabled = false;
    image.hidden = false;
    preview.hidden = demo || !asset?.film;
  }
  close.onclick = () => { hideModel(); sync(); $("#details").focus(); };

  // Swap between the sculpted mannequin head and a realistic GNM face.
  async function applyFace() {
    faceMode.querySelector("span").textContent = face.real ? "Mannequin head" : "Realistic face";
    newFace.hidden = canvas.hidden || !face.real;
    try {
      headModule ??= await import("./real-head.js");
      faceMode.disabled = newFace.disabled = true;
      await headModule.setRealHead(mannequin, face.real ? face.seed : null);
      headModule.syncHead(mannequin, outfit?.userData.hide);
    } catch {
      notify("Realistic face unavailable. Showing the mannequin head.");
      face = { ...face, real: false };
      faceMode.querySelector("span").textContent = "Realistic face";
      newFace.hidden = true;
    } finally {
      faceMode.disabled = newFace.disabled = false;
    }
  }
  faceMode.onclick = () => { face = { ...face, real: !face.real }; saveFace(face); applyFace(); };
  newFace.onclick = () => { face = { real: true, seed: (Math.random() * 2 ** 31) >>> 0 }; saveFace(face); applyFace(); };
  inspect.onclick = async () => {
    const id = ++modelRequest;
    inspect.textContent = "Loading 3D…";
    inspect.disabled = true;
    try {
      const [{ Stage }, { buildMannequin, makeSkin }, { buildOutfit }] = await Promise.all([
        import("./stage.js"), import("./mannequin.js"), import("./garments.js")
      ]);
      if (id !== modelRequest || !$("#info").open) return;
      if (!stage) {
        stage = new Stage(canvas, { quality: "low" });
        mannequin = buildMannequin(makeSkin());
        stage.turntable.add(mannequin);
        stage.start();
        applyFace();
      }
      if (outfit) {
        stage.turntable.remove(outfit);
        outfit.traverse(part => {
          part.geometry?.dispose();
          for (const material of [part.material].flat().filter(Boolean)) {
            for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
            material.dispose();
          }
        });
      }
      outfit = buildOutfit(uniform);
      stage.turntable.add(outfit);
      for (const part of mannequin.children) part.visible = !outfit.userData.hide.has(part.name);
      headModule?.syncHead(mannequin, outfit.userData.hide);
      stage.setAccent(branchById(uniform.branch).accent);
      stop();
      preview.hidden = image.hidden = empty.hidden = true;
      canvas.hidden = close.hidden = faceMode.hidden = false;
      newFace.hidden = !face.real;
      stage.resize();
      stage.active = true;
      $("#info").close();
      close.focus();
    } catch {
      hideModel();
      inspect.textContent = "3D unavailable · Retry";
    } finally {
      inspect.disabled = false;
      if (inspect.textContent.startsWith("Loading")) inspect.textContent = "Inspect in 3D";
    }
  };

  // One horizontal gesture advances one card. Vertical scrolling and pinch zoom stay native.
  let gesture;
  study.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest("button, canvas") || !canvas.hidden) {
      gesture = null;
      return;
    }
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
    study.setPointerCapture(e.pointerId);
  });
  study.addEventListener("pointercancel", () => { gesture = null; });
  study.addEventListener("pointerup", e => {
    if (gesture?.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.6) move(dx < 0 ? 1 : -1);
  });

  function show(u) {
    stop();
    uniform = u;
    asset = STUDIES[u.id];
    hideModel();
    inspect.hidden = !u.build;
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    empty.hidden = true;
    image.alt = "Full-length portrait of " + u.name + (u.period ? ", " + u.period : "");
    image.removeAttribute("src");
    image.src = "studies/" + asset.portrait;
    sync();
  }
  return { show, sync };
}
