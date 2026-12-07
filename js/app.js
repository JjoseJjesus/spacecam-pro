/**
 * SPACECAM PRO — Orquestador Principal, Gestos, Captura HD y Estudio Pro (app.js)
 */

import { CameraController } from './camera.js';
import { DeviceProfiler } from './device-profiler.js';
import { SceneAnalyzer, ENV_PRESETS, getPreset } from './analyzer.js';
import {
  PRO_FILTERS,
  getRecommendedFilters,
  buildLivePreviewFilter,
  renderEnhancedImage,
  stackFramesDenoise,
  fuseHdrExposures,
  fuseRealHdrFrames
} from './filters.js';

const $ = (id) => document.getElementById(id);
const RECIPES_KEY = 'spacecam_pro_recipes_v1';
const MODE_LIST = [
  'portrait', 'landscape', 'night', 'food', 'product', 'street',
  'macro', 'backlight', 'golden', 'document', 'pets', 'sports'
];
const GRID_CYCLE = ['thirds', 'golden', 'diagonal', 'none'];
const ASPECT_CYCLE = ['4:3', '16:9', '1:1', '3:4', '9:16'];

const state = {
  autoPro: true,
  photoMode: 'portrait',
  filterCat: 'all',
  filter: 'kodak_portra',
  filterIntensity: 80,
  hdr: true,
  peaking: false,
  zebra: false,
  gridIdx: 0,
  timer: 0,
  burst: false,
  aspectIdx: 0,
  zoom: 1,
  focus: 0,
  ev: 0,
  iso: 0,
  wb: 5300,
  tint: 0,
  shadows: 15,
  highlights: -10,
  whites: 4,
  blacks: -2,
  contrast: 4,
  saturation: -4,
  vibrance: 8,
  warmth: 4,
  sharpness: 20,
  clarity: 6,
  vignette: 12,
  bokeh: 45,
  grain: 5,
  denoise: 12,
  focusX: 0.5,
  focusY: 0.5,
  aeAfLocked: false,
  analysis: null,
  appliedSuggestionIds: new Set(),
  notifiedFallbacks: new Set()
};

const studio = {
  fullCanvas: document.createElement('canvas'),
  workCanvas: document.createElement('canvas'),
  opts: {},
  history: [],
  historyIdx: -1,
  versions: [],
  cropRatio: 'free',
  hasPhoto: false,
  envLabel: 'Retrato'
};

const videoEl = $('camera-video');
const previewCanvas = $('preview-canvas');
const previewCtx = previewCanvas.getContext('2d');
const peakingCanvas = $('peaking-canvas');
const zebraCanvas = $('zebra-canvas');
const histogramCanvas = $('histogram-canvas');
const viewfinderEl = $('viewfinder');
const focusReticle = $('focus-reticle');
const reticleEvSlider = $('reticle-ev-slider');
const reticleStatus = $('reticle-status');

const camera = new CameraController(videoEl);
const profiler = new DeviceProfiler();
const analyzer = new SceneAnalyzer();

let deviceReport = null;

let lastAnalysisTs = 0;
let lastThumbTs = 0;
let reticleTimeout = null;
let toastTimeout = null;
let studioRenderTimer = null;
let isCapturing = false;
let lastRenderedAdviceSig = '';

function haptic(ms = 12) {
  if (navigator.vibrate) {
    try { navigator.vibrate(ms); } catch {}
  }
}

function showToast(msg, duration = 2300) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add('hidden'), duration);
}

function getAspectRatio(aspectStr) {
  switch (aspectStr) {
    case '16:9': return 16 / 9;
    case '9:16': return 9 / 16;
    case '1:1': return 1;
    case '3:4': return 3 / 4;
    default: return 4 / 3;
  }
}

function setAutoPro(enabled) {
  state.autoPro = enabled;
  const btn = $('btn-auto-pro');
  btn.classList.toggle('active', enabled);
  btn.setAttribute('aria-pressed', String(enabled));
}

function applyPresetForMode(modeId, fromAuto = false) {
  state.photoMode = modeId;
  const preset = getPreset(modeId);
  Object.assign(state, {
    filter: preset.filter,
    filterIntensity: preset.filterIntensity,
    ev: preset.ev,
    contrast: preset.contrast,
    shadows: preset.shadows,
    highlights: preset.highlights,
    whites: preset.whites,
    blacks: preset.blacks,
    saturation: preset.saturation,
    vibrance: preset.vibrance,
    warmth: preset.warmth,
    tint: preset.tint,
    wb: preset.wb,
    sharpness: preset.sharpness,
    clarity: preset.clarity,
    bokeh: preset.bokeh,
    vignette: preset.vignette,
    grain: preset.grain,
    denoise: preset.denoise,
    hdr: preset.hdr,
    zoom: preset.zoom
  });

  if (camera.demoMode) camera.setDemoScene(modeId);
  updateModePillsUI(fromAuto);
  syncProUI();
  applyCameraHardware();
}

function updateModePillsUI(isAuto = false) {
  document.querySelectorAll('#photo-modes .mode-pill').forEach((pill) => {
    const active = pill.dataset.mode === state.photoMode;
    pill.classList.toggle('active', active);
    pill.classList.toggle('auto', active && isAuto);
    if (active) pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  });
}

async function applyCameraHardware() {
  const res = await camera.applyHardwareParams(state);
  res.digitalFallback.forEach((cap) => {
    if (!state.notifiedFallbacks.has(cap)) {
      state.notifiedFallbacks.add(cap);
      const names = { zoom: 'Zoom', ev: 'Exposición', iso: 'ISO', wb: 'Balance de blancos', focus: 'Enfoque manual' };
      showToast(`${names[cap] || cap}: ajuste digital activo en este navegador`);
    }
  });
}

// --- Filter Strips with Real Live Thumbnails & ★ Recommendations ---
function buildFilterStrip(containerEl, activeId, category, envId, onSelect) {
  const recommended = getRecommendedFilters(envId);
  const filtered = PRO_FILTERS.filter((f) => category === 'all' || f.cat === category);

  // Sort recommended filters first when viewing "all"
  const sorted = [...filtered].sort((a, b) => {
    const ra = recommended.includes(a.id) ? 0 : 1;
    const rb = recommended.includes(b.id) ? 0 : 1;
    return ra - rb;
  });

  containerEl.innerHTML = '';
  sorted.forEach((f) => {
    const btn = document.createElement('button');
    btn.className = `filter-card${f.id === activeId ? ' active' : ''}${recommended.includes(f.id) ? ' recommended' : ''}`;
    btn.dataset.filter = f.id;
    btn.innerHTML = `
      <canvas class="filter-thumb" width="60" height="44"></canvas>
      <span class="filter-name">${f.name}</span>
    `;
    btn.addEventListener('click', () => {
      haptic(10);
      onSelect(f.id);
    });
    containerEl.appendChild(btn);
  });
}

function refreshFilterThumbnails(containerEl, source) {
  if (!source) return;
  containerEl.querySelectorAll('.filter-card').forEach((card) => {
    const id = card.dataset.filter;
    const cvs = card.querySelector('canvas');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    ctx.save();
    ctx.filter = buildLivePreviewFilter({ filter: id, filterIntensity: 90, ev: 0, wb: 5200 });
    ctx.drawImage(source, 0, 0, cvs.width, cvs.height);
    ctx.restore();
  });
}

function updateFilterActiveClass(containerEl, activeId) {
  containerEl.querySelectorAll('.filter-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.filter === activeId);
  });
}

// --- Sync Pro Sliders & Top Buttons ---
function syncProUI() {
  $('param-focus').value = state.focus;
  $('val-focus').textContent = state.focus === 0 ? 'AF Auto' : `MF ${state.focus}%`;

  $('param-ev').value = state.ev;
  $('val-ev').textContent = `${state.ev > 0 ? '+' : ''}${Number(state.ev).toFixed(1)}`;
  reticleEvSlider.value = state.ev;

  $('param-iso').value = state.iso;
  $('val-iso').textContent = state.iso === 0 ? 'AUTO' : `${state.iso}`;

  $('param-wb').value = state.wb;
  $('val-wb').textContent = state.wb === 5200 ? 'Auto' : `${state.wb}K`;

  $('param-tint').value = state.tint;
  $('val-tint').textContent = `${state.tint > 0 ? '+' : ''}${state.tint}`;

  $('param-shadows').value = state.shadows;
  $('val-shadows').textContent = `${state.shadows > 0 ? '+' : ''}${state.shadows}`;

  $('param-highlights').value = state.highlights;
  $('val-highlights').textContent = `${state.highlights > 0 ? '+' : ''}${state.highlights}`;

  $('param-sharpness').value = state.sharpness;
  $('val-sharpness').textContent = `${state.sharpness}%`;

  $('param-clarity').value = state.clarity;
  $('val-clarity').textContent = `${state.clarity}%`;

  $('param-bokeh').value = state.bokeh;
  $('val-bokeh').textContent = `${state.bokeh}%`;

  $('param-vignette').value = state.vignette;
  $('val-vignette').textContent = `${state.vignette}%`;

  $('param-grain').value = state.grain;
  $('val-grain').textContent = `${state.grain}%`;

  $('filter-intensity').value = state.filterIntensity;
  $('filter-intensity-val').textContent = `${state.filterIntensity}%`;

  $('btn-hdr').classList.toggle('active', state.hdr);
  $('btn-peaking').classList.toggle('active', state.peaking);
  $('btn-zebra').classList.toggle('active', state.zebra);
  $('btn-burst').classList.toggle('active', state.burst);
  $('btn-timer').classList.toggle('active', state.timer > 0);
  $('timer-label').textContent = `${state.timer}s`;
  $('aspect-label').textContent = ASPECT_CYCLE[state.aspectIdx];

  peakingCanvas.classList.toggle('hidden', !state.peaking);
  zebraCanvas.classList.toggle('hidden', !state.zebra);

  document.querySelectorAll('.zoom-chip').forEach((z) => {
    z.classList.toggle('active', Math.abs(parseFloat(z.dataset.zoom) - state.zoom) < 0.2);
  });

  updateFilterActiveClass($('filters-strip'), state.filter);
}

// --- Smart Recommendations Render ---
function renderAdvice(analysis) {
  const preset = getPreset(state.photoMode);
  $('advice-text').textContent = preset.advice;

  const sig =
    analysis.suggestions.map((s) => s.id).join('|') +
    '|' +
    [...state.appliedSuggestionIds].join(',');
  if (sig === lastRenderedAdviceSig) return;
  lastRenderedAdviceSig = sig;

  const list = $('suggestions-list');
  list.innerHTML = '';
  analysis.suggestions.forEach((item) => {
    const applied = state.appliedSuggestionIds.has(item.id);
    const chip = document.createElement('button');
    chip.className = `suggestion-chip${applied ? ' applied' : ''}`;
    chip.innerHTML = `<span>${item.icon} ${item.label}</span><span class="chip-action">${applied ? '✓' : item.actionText}</span>`;
    chip.addEventListener('click', () => {
      haptic(10);
      if (item.patch.switchMode) {
        applyPresetForMode(item.patch.switchMode, false);
        showToast(`Modo cambiado a ${getPreset(item.patch.switchMode).name}`);
      } else {
        Object.assign(state, item.patch);
        state.appliedSuggestionIds.add(item.id);
        syncProUI();
        applyCameraHardware();
        showToast(`Aplicado: ${item.actionText}`);
      }
      lastRenderedAdviceSig = '';
      if (state.analysis) renderAdvice(state.analysis);
    });
    list.appendChild(chip);
  });
}

// --- Main Live Viewfinder Loop (>=24–60 fps) ---
function liveLoop(ts) {
  requestAnimationFrame(liveLoop);

  const src = camera.getFrameSource();
  if (!src) return;

  const srcW = src.videoWidth || src.width;
  const srcH = src.videoHeight || src.height;
  if (!srcW || !srcH) return;

  const rect = viewfinderEl.getBoundingClientRect();
  const dprCap = deviceReport?.tuning?.viewfinderDprCap || 1.5;
  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  const targetW = Math.max(320, Math.round(rect.width * dpr));
  const targetH = Math.max(320, Math.round(rect.height * dpr));

  if (previewCanvas.width !== targetW || previewCanvas.height !== targetH) {
    previewCanvas.width = targetW;
    previewCanvas.height = targetH;
  }

  // Digital zoom crop when sensor does not support optical/hardware zoom
  const digitalZoom = camera.capabilities.zoom ? 1 : Math.max(1, state.zoom);
  const targetAspect = targetW / targetH;
  const srcAspect = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;
  if (srcAspect > targetAspect) {
    cropW = srcH * targetAspect;
  } else {
    cropH = srcW / targetAspect;
  }
  cropW /= digitalZoom;
  cropH /= digitalZoom;

  const sx = (srcW - cropW) * 0.5;
  const sy = (srcH - cropH) * 0.5;

  previewCtx.save();
  previewCtx.filter = buildLivePreviewFilter(state);
  if (camera.facingMode === 'user' && !camera.demoMode) {
    previewCtx.translate(targetW, 0);
    previewCtx.scale(-1, 1);
  }
  previewCtx.drawImage(src, sx, sy, cropW, cropH, 0, 0, targetW, targetH);
  previewCtx.restore();

  // Refresh filter live thumbnails every 1.2s when filter drawer is open
  if (!$('drawer-filters').classList.contains('hidden') && ts - lastThumbTs > 1200) {
    lastThumbTs = ts;
    refreshFilterThumbnails($('filters-strip'), src);
  }

  // Run computer-vision scene analyzer at optimal interval for this phone
  const analysisInterval = deviceReport?.tuning?.analysisIntervalMs || 440;
  if (ts - lastAnalysisTs > analysisInterval) {
    lastAnalysisTs = ts;
    const analysis = analyzer.analyze(src, state.focusX, state.focusY, state.photoMode);
    if (!analysis) return;
    state.analysis = analysis;

    // Auto Pro adaptive correction (if user hasn't manually overridden)
    if (state.autoPro) {
      const adapt = analysis.adaptiveProfile;
      state.ev = adapt.ev;
      state.shadows = adapt.shadows;
      state.highlights = adapt.highlights;
      state.wb = adapt.wb;
      state.contrast = adapt.contrast;
      state.clarity = adapt.clarity;
      $('val-ev').textContent = `${state.ev > 0 ? '+' : ''}${state.ev.toFixed(1)}`;
      $('val-wb').textContent = `${state.wb}K`;
    }

    // Update HUD pills
    const detName = getPreset(analysis.detectedEnv).name;
    const activeName = getPreset(state.photoMode).name;
    $('env-text').textContent =
      analysis.detectedEnv === state.photoMode ? `${activeName} • Óptimo` : `${activeName} (Detectado: ${detName})`;

    const fBadge = $('focus-badge');
    fBadge.className = `hud-pill ${analysis.focusState === 'sharp' ? 'sharp' : analysis.focusState === 'soft' ? 'soft' : ''}`;
    $('focus-text').textContent = `AF ${analysis.focusScore}% • ${analysis.focusLabel}`;

    $('light-text').textContent = `Luz ${analysis.lightLabel}`;
    $('kelvin-readout').textContent = `${analysis.kelvin}K`;

    $('shake-badge').classList.toggle('hidden', !analysis.isShaking);

    analyzer.drawHistogram(histogramCanvas, analysis.histogram);
    if (state.peaking) analyzer.drawFocusPeaking(peakingCanvas, analysis.gray, analysis.sampleW, analysis.sampleH);
    if (state.zebra) analyzer.drawZebras(zebraCanvas, analysis.gray, analysis.sampleW, analysis.sampleH);

    renderAdvice(analysis);
  }
}

// --- Frame Capture Helper (Full Resolution, Respecting Aspect, Mirroring & Device Max Px) ---
function cropSourceToCanvas(src) {
  const srcW = src.videoWidth || src.width;
  const srcH = src.videoHeight || src.height;
  const digitalZoom = camera.capabilities.zoom ? 1 : Math.max(1, state.zoom);
  const ratio = getAspectRatio(ASPECT_CYCLE[state.aspectIdx]);

  let cropW = srcW;
  let cropH = srcH;
  if (srcW / srcH > ratio) {
    cropW = Math.round(srcH * ratio);
  } else {
    cropH = Math.round(srcW / ratio);
  }
  cropW = Math.round(cropW / digitalZoom);
  cropH = Math.round(cropH / digitalZoom);
  const sx = Math.round((srcW - cropW) * 0.5);
  const sy = Math.round((srcH - cropH) * 0.5);

  const maxPx = deviceReport?.tuning?.exportMaxPx || 3000;
  const scale = Math.min(1, maxPx / Math.max(cropW, cropH));
  const outW = Math.round(cropW * scale);
  const outH = Math.round(cropH * scale);

  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d');
  ctx.save();
  if (camera.facingMode === 'user' && !camera.demoMode) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, sx, sy, cropW, cropH, 0, 0, outW, outH);
  ctx.restore();
  return c;
}

function grabFullFrame() {
  const src = camera.getFrameSource();
  if (!src) return null;
  return cropSourceToCanvas(src);
}

async function capturePhoto() {
  if (isCapturing) return;
  if (!camera.getFrameSource()) {
    showToast('Activa la cámara o el Modo Demo primero');
    return;
  }

  isCapturing = true;
  haptic(18);
  const tuning = deviceReport?.tuning || {
    useNativeTakePhoto: false,
    useHardwareHdrBracketing: false,
    nightStackFrames: 6,
    burstFrames: 5
  };

  // Shake alert in Night mode
  if (state.photoMode === 'night' && state.analysis?.isShaking) {
    showToast('Mantén firme el móvil para el apilado nocturno', 1600);
  }

  // Timer countdown
  if (state.timer > 0) {
    const overlay = $('countdown-overlay');
    const numEl = $('countdown-number');
    overlay.classList.remove('hidden');
    for (let s = state.timer; s > 0; s--) {
      numEl.textContent = String(s);
      haptic(10);
      await new Promise((r) => setTimeout(r, 950));
    }
    overlay.classList.add('hidden');
  }

  const stackBox = $('stack-progress');
  const stackText = $('stack-text');
  const stackBar = $('stack-bar');

  let rawCanvas = null;

  if (state.burst) {
    // Burst mode adapted to device tier (3 / 5 / 6 frames)
    const totalBurst = tuning.burstFrames;
    stackBox.classList.remove('hidden');
    stackText.textContent = `Ráfaga (${totalBurst} tomas): eligiendo la más nítida…`;
    let bestCanvas = null;
    let bestSharp = -1;
    for (let i = 0; i < totalBurst; i++) {
      stackBar.style.width = `${((i + 1) / totalBurst) * 100}%`;
      const frame = grabFullFrame();
      const score = analyzer.analyze(frame, state.focusX, state.focusY, state.photoMode)?.focusScore || 0;
      if (score >= bestSharp) {
        bestSharp = score;
        bestCanvas = frame;
      }
      await new Promise((r) => setTimeout(r, 85));
    }
    rawCanvas = bestCanvas;
    stackBox.classList.add('hidden');
    showToast(`Ráfaga lista (mejor nitidez: ${bestSharp}%)`);
  } else if (state.photoMode === 'night') {
    // Night stacking adapted to device tier (4 / 6 / 10 frames)
    stackBox.classList.remove('hidden');
    const count = tuning.nightStackFrames;
    const frames = [];
    for (let i = 0; i < count; i++) {
      stackText.textContent = `Nocturna (${deviceReport?.tierLabel || 'PRO'}): apilando ${i + 1}/${count}…`;
      stackBar.style.width = `${((i + 1) / count) * 100}%`;
      frames.push(grabFullFrame());
      await new Promise((r) => setTimeout(r, 100));
    }
    rawCanvas = document.createElement('canvas');
    stackFramesDenoise(frames, rawCanvas);
    stackBox.classList.add('hidden');
  } else if (state.photoMode === 'backlight' || state.hdr) {
    stackBox.classList.remove('hidden');
    if (tuning.useHardwareHdrBracketing && !camera.demoMode) {
      stackText.textContent = 'HDR Real Hardware: capturando 3 exposiciones…';
      const bracket = await camera.captureHardwareHdrBracket(grabFullFrame, state.ev, (step, tot) => {
        stackBar.style.width = `${(step / tot) * 85}%`;
      });
      if (bracket) {
        rawCanvas = document.createElement('canvas');
        fuseRealHdrFrames(bracket, rawCanvas);
        stackBar.style.width = '100%';
      }
    }
    if (!rawCanvas) {
      stackText.textContent = 'HDR Inteligente: fusionando 3 exposiciones…';
      stackBar.style.width = '65%';
      let base = null;
      if (tuning.useNativeTakePhoto) {
        const bmp = await camera.takeNativePhoto();
        if (bmp) {
          base = cropSourceToCanvas(bmp);
          bmp.close();
        }
      }
      if (!base) base = grabFullFrame();
      rawCanvas = document.createElement('canvas');
      fuseHdrExposures(base, rawCanvas);
      stackBar.style.width = '100%';
    }
    await new Promise((r) => setTimeout(r, 100));
    stackBox.classList.add('hidden');
  } else {
    // Prefer native full-sensor ImageCapture.takePhoto() when phone supports it!
    if (tuning.useNativeTakePhoto) {
      const bmp = await camera.takeNativePhoto();
      if (bmp) {
        rawCanvas = cropSourceToCanvas(bmp);
        bmp.close();
      }
    }
    if (!rawCanvas) rawCanvas = grabFullFrame();
  }

  // Shutter visual flash
  const flash = $('shutter-flash');
  flash.classList.add('flash');
  setTimeout(() => flash.classList.remove('flash'), 120);

  openStudio(rawCanvas, getPreset(state.photoMode).name);
  isCapturing = false;
}

// --- ESTUDIO PRO ---
function buildWorkingCopy(fullCanvas) {
  const maxW = deviceReport?.tuning?.studioWorkMaxPx || 960;
  const scale = Math.min(1, maxW / Math.max(fullCanvas.width, fullCanvas.height));
  studio.workCanvas.width = Math.round(fullCanvas.width * scale);
  studio.workCanvas.height = Math.round(fullCanvas.height * scale);
  studio.workCanvas.getContext('2d').drawImage(fullCanvas, 0, 0, studio.workCanvas.width, studio.workCanvas.height);
}

function pushHistory() {
  studio.history = studio.history.slice(0, studio.historyIdx + 1);
  studio.history.push(JSON.parse(JSON.stringify(studio.opts)));
  if (studio.history.length > 25) studio.history.shift();
  studio.historyIdx = studio.history.length - 1;
}

function openStudio(sourceCanvas, envLabel) {
  studio.hasPhoto = true;
  studio.envLabel = envLabel;
  studio.fullCanvas.width = sourceCanvas.width;
  studio.fullCanvas.height = sourceCanvas.height;
  studio.fullCanvas.getContext('2d').drawImage(sourceCanvas, 0, 0);

  buildWorkingCopy(studio.fullCanvas);

  studio.opts = {
    filter: state.filter,
    filterIntensity: state.filterIntensity,
    hdr: state.hdr,
    ev: state.ev,
    contrast: state.contrast,
    shadows: state.shadows,
    highlights: state.highlights,
    whites: state.whites,
    blacks: state.blacks,
    saturation: state.saturation,
    vibrance: state.vibrance,
    warmth: state.warmth,
    tint: state.tint,
    wb: state.wb,
    sharpness: state.sharpness,
    clarity: state.clarity,
    denoise: state.denoise,
    vignette: state.vignette,
    bokeh: state.bokeh,
    grain: state.grain,
    rotate: 0,
    perspV: 0,
    perspH: 0,
    castR: 1,
    castG: 1,
    castB: 1,
    focusX: state.focusX,
    focusY: state.focusY
  };

  studio.history = [];
  studio.historyIdx = -1;
  pushHistory();

  $('studio-meta').textContent = `${envLabel} • ${sourceCanvas.width}×${sourceCanvas.height}px`;

  // Before canvas
  const beforeC = $('studio-before-canvas');
  beforeC.width = studio.workCanvas.width;
  beforeC.height = studio.workCanvas.height;
  beforeC.getContext('2d').drawImage(studio.workCanvas, 0, 0);

  // Build studio filters with real preview of this photo
  buildFilterStrip($('studio-filters-strip'), studio.opts.filter, 'all', state.photoMode, (id) => {
    studio.opts.filter = id;
    pushHistory();
    syncStudioUI();
    renderStudio();
  });
  refreshFilterThumbnails($('studio-filters-strip'), studio.workCanvas);

  syncStudioUI();
  renderStudio();
  renderRecipesList();
  $('studio-modal').classList.remove('hidden');
}

function syncStudioUI() {
  const o = studio.opts;
  const map = [
    ['st-ev', 'st-ev-v', o.ev, (v) => `${v > 0 ? '+' : ''}${Number(v).toFixed(2)}`],
    ['st-contrast', 'st-contrast-v', o.contrast, String],
    ['st-shadows', 'st-shadows-v', o.shadows, String],
    ['st-highlights', 'st-highlights-v', o.highlights, String],
    ['st-whites', 'st-whites-v', o.whites, String],
    ['st-blacks', 'st-blacks-v', o.blacks, String],
    ['st-saturation', 'st-saturation-v', o.saturation, String],
    ['st-vibrance', 'st-vibrance-v', o.vibrance, String],
    ['st-warmth', 'st-warmth-v', o.warmth, String],
    ['st-tint', 'st-tint-v', o.tint, String],
    ['st-sharpness', 'st-sharpness-v', o.sharpness, (v) => `${v}%`],
    ['st-clarity', 'st-clarity-v', o.clarity, (v) => `${v}%`],
    ['st-denoise', 'st-denoise-v', o.denoise, (v) => `${v}%`],
    ['st-vignette', 'st-vignette-v', o.vignette, (v) => `${v}%`],
    ['st-bokeh', 'st-bokeh-v', o.bokeh, (v) => `${v}%`],
    ['st-grain', 'st-grain-v', o.grain, (v) => `${v}%`],
    ['st-rotate', 'st-rotate-v', o.rotate, (v) => `${v}°`],
    ['st-persp-v', 'st-persp-v-v', o.perspV, String],
    ['st-persp-h', 'st-persp-h-v', o.perspH, String],
    ['st-filter-int', 'st-filter-int-v', o.filterIntensity, (v) => `${v}%`]
  ];
  map.forEach(([id, vid, val, fmt]) => {
    $(id).value = val;
    $(vid).textContent = fmt(val);
  });
  updateFilterActiveClass($('studio-filters-strip'), o.filter);
}

function renderStudio() {
  const afterC = $('studio-after-canvas');
  renderEnhancedImage(studio.workCanvas, afterC, studio.opts);
  const thumb = $('last-thumb');
  thumb.src = afterC.toDataURL('image/jpeg', 0.65);
  thumb.classList.remove('hidden');
  $('thumb-placeholder').classList.add('hidden');
}

function scheduleStudioRender() {
  clearTimeout(studioRenderTimer);
  studioRenderTimer = setTimeout(renderStudio, 35);
}

// Export full resolution (JPEG 0.95 or PNG)
function exportFullResCanvas() {
  const out = document.createElement('canvas');
  renderEnhancedImage(studio.fullCanvas, out, studio.opts);
  return out;
}

async function saveOrSharePhoto(share = false) {
  showToast('Procesando máxima resolución…', 1500);
  await new Promise((r) => setTimeout(r, 40));

  const outCanvas = exportFullResCanvas();
  const fmt = $('export-format').value;
  const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
  const ext = fmt === 'png' ? 'png' : 'jpg';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `SpacecamPro_${state.photoMode}_${stamp}.${ext}`;

  if (share && navigator.canShare) {
    outCanvas.toBlob(async (blob) => {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Spacecam Pro' });
          return;
        } catch {}
      }
      downloadBlob(blob, filename);
    }, mime, 0.95);
  } else {
    outCanvas.toBlob((blob) => downloadBlob(blob, filename), mime, 0.95);
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Guardado: ${filename}`);
}

// Recipes & Versions
function loadRecipes() {
  try { return JSON.parse(localStorage.getItem(RECIPES_KEY) || '[]'); } catch { return []; }
}

function saveRecipes(list) {
  try { localStorage.setItem(RECIPES_KEY, JSON.stringify(list)); } catch {}
}

function renderRecipesList() {
  const wrap = $('recipes-list');
  wrap.innerHTML = '';

  studio.versions.forEach((v, idx) => {
    const b = document.createElement('button');
    b.className = 'recipe-chip';
    b.textContent = `Versión ${idx + 1}`;
    b.addEventListener('click', () => {
      studio.opts = JSON.parse(JSON.stringify(v));
      pushHistory();
      syncStudioUI();
      renderStudio();
      showToast(`Cargada Versión ${idx + 1}`);
    });
    wrap.appendChild(b);
  });

  loadRecipes().forEach((rec) => {
    const b = document.createElement('button');
    b.className = 'recipe-chip';
    b.textContent = `★ ${rec.name}`;
    b.addEventListener('click', () => {
      Object.assign(studio.opts, rec.opts);
      pushHistory();
      syncStudioUI();
      renderStudio();
      showToast(`Receta aplicada: ${rec.name}`);
    });
    wrap.appendChild(b);
  });
}

// Import photo with proper EXIF orientation via createImageBitmap
async function importImageFile(file) {
  if (!file) return;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    bmp.close();

    const det = analyzer.analyze(c, 0.5, 0.5, state.photoMode);
    if (det) {
      applyPresetForMode(det.detectedEnv, true);
      Object.assign(state, det.adaptiveProfile);
    }
    openStudio(c, `Importada • ${getPreset(det?.detectedEnv || state.photoMode).name}`);
    showToast('Foto importada con orientación EXIF y análisis automático');
  } catch {
    showToast('No se pudo leer esa imagen');
  }
}

// --- Gestures (Tap-to-focus, Long-Press AE/AF Lock, Pinch Zoom, Swipe Modes) ---
function wireViewfinderGestures() {
  let pointers = new Map();
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let downX = 0;
  let downY = 0;
  let longPressTimer = null;
  let didLongPress = false;

  viewfinderEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoom-bar, .focus-reticle, .camera-fallback')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downX = e.clientX;
    downY = e.clientY;
    didLongPress = false;

    if (pointers.size === 2) {
      clearTimeout(longPressTimer);
      const pts = [...pointers.values()];
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom = state.zoom;
      return;
    }

    longPressTimer = setTimeout(() => {
      didLongPress = true;
      haptic(25);
      triggerFocusAt(e.clientX, e.clientY, true);
      showToast('AE/AF Bloqueado');
    }, 520);
  });

  viewfinderEl.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2 && pinchStartDist > 10) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextZoom = Math.max(0.5, Math.min(5, Number((pinchStartZoom * (dist / pinchStartDist)).toFixed(2))));
      state.zoom = nextZoom;
      syncProUI();
      applyCameraHardware();
    } else if (Math.hypot(e.clientX - downX, e.clientY - downY) > 14) {
      clearTimeout(longPressTimer);
    }
  });

  viewfinderEl.addEventListener('pointerup', (e) => {
    clearTimeout(longPressTimer);
    const wasSingle = pointers.size === 1;
    pointers.delete(e.pointerId);
    if (!wasSingle || didLongPress) return;

    const dx = e.clientX - downX;
    const dy = e.clientY - downY;

    // Horizontal swipe between photo modes
    if (Math.abs(dx) > 65 && Math.abs(dy) < 45) {
      const idx = MODE_LIST.indexOf(state.photoMode);
      const nextIdx = (idx + (dx < 0 ? 1 : -1) + MODE_LIST.length) % MODE_LIST.length;
      setAutoPro(false);
      applyPresetForMode(MODE_LIST[nextIdx], false);
      haptic(12);
      showToast(`Modo ${getPreset(MODE_LIST[nextIdx]).name}`);
      return;
    }

    // Tap to focus
    if (Math.hypot(dx, dy) < 14) {
      triggerFocusAt(e.clientX, e.clientY, false);
    }
  });

  viewfinderEl.addEventListener('pointercancel', (e) => {
    clearTimeout(longPressTimer);
    pointers.delete(e.pointerId);
  });
}

function triggerFocusAt(clientX, clientY, lockAeAf) {
  const rect = viewfinderEl.getBoundingClientRect();
  const x = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
  const y = Math.max(0.1, Math.min(0.88, (clientY - rect.top) / rect.height));
  state.focusX = x;
  state.focusY = y;
  state.aeAfLocked = lockAeAf;

  focusReticle.style.left = `${x * 100}%`;
  focusReticle.style.top = `${y * 100}%`;
  focusReticle.classList.remove('hidden');
  focusReticle.classList.toggle('locked', lockAeAf);
  reticleStatus.textContent = lockAeAf ? 'AE/AF • BLOQUEADO' : 'ENFOCANDO…';

  camera.triggerTapFocus(x, y, lockAeAf);
  if (!lockAeAf) {
    setTimeout(() => {
      const s = state.analysis?.focusScore ?? 78;
      reticleStatus.textContent = `AF • ${s}%`;
    }, 240);
  }

  clearTimeout(reticleTimeout);
  if (!lockAeAf) {
    reticleTimeout = setTimeout(() => focusReticle.classList.add('hidden'), 4200);
  }
}

// --- Wire All UI Events ---
function wireEvents() {
  wireViewfinderGestures();

  // Reticle EV slider
  reticleEvSlider.addEventListener('input', (e) => {
    setAutoPro(false);
    state.ev = parseFloat(e.target.value);
    syncProUI();
    applyCameraHardware();
  });

  // Top bar actions
  $('btn-flash').addEventListener('click', async () => {
    haptic(10);
    const res = await camera.setTorch(!camera.torchOn);
    $('btn-flash').classList.toggle('active', res.enabled);
    showToast(res.supported ? (res.enabled ? 'Antorcha activada' : 'Antorcha apagada') : 'Flash/antorcha no soportado en este lente');
  });

  $('btn-hdr').addEventListener('click', () => {
    state.hdr = !state.hdr;
    syncProUI();
    showToast(state.hdr ? 'HDR 3 exposiciones activado' : 'HDR desactivado');
  });

  $('btn-peaking').addEventListener('click', () => {
    state.peaking = !state.peaking;
    syncProUI();
    showToast(state.peaking ? 'Focus Peaking (AF+) activado' : 'Focus Peaking desactivado');
  });

  $('btn-zebra').addEventListener('click', () => {
    state.zebra = !state.zebra;
    syncProUI();
    showToast(state.zebra ? 'Zebras de sobreexposición activadas' : 'Zebras desactivadas');
  });

  $('btn-grid').addEventListener('click', () => {
    state.gridIdx = (state.gridIdx + 1) % GRID_CYCLE.length;
    const type = GRID_CYCLE[state.gridIdx];
    const overlay = $('grid-overlay');
    overlay.classList.toggle('hidden', type === 'none');
    overlay.dataset.type = type;
    $('btn-grid').classList.toggle('active', type !== 'none');
    const names = { thirds: 'Regla de tercios', golden: 'Proporción áurea', diagonal: 'Diagonales', none: 'Sin cuadrícula' };
    showToast(`Cuadrícula: ${names[type]}`);
  });

  $('btn-timer').addEventListener('click', () => {
    const order = [0, 3, 10];
    state.timer = order[(order.indexOf(state.timer) + 1) % order.length];
    syncProUI();
    showToast(state.timer ? `Temporizador: ${state.timer}s` : 'Temporizador desactivado');
  });

  $('btn-burst').addEventListener('click', () => {
    state.burst = !state.burst;
    syncProUI();
    showToast(state.burst ? 'Modo Ráfaga (5 fotos, elige la más nítida)' : 'Ráfaga desactivada');
  });

  $('btn-aspect').addEventListener('click', () => {
    state.aspectIdx = (state.aspectIdx + 1) % ASPECT_CYCLE.length;
    syncProUI();
    showToast(`Relación de aspecto: ${ASPECT_CYCLE[state.aspectIdx]}`);
  });

  $('btn-device').addEventListener('click', () => {
    renderDeviceDialog();
    $('device-dialog').showModal();
  });
  $('btn-device-close').addEventListener('click', () => $('device-dialog').close());

  document.querySelectorAll('#dev-tier-bar .ratio-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      profiler.setOverrideTier(btn.dataset.tier);
      document.querySelectorAll('#dev-tier-bar .ratio-chip').forEach((b) => b.classList.toggle('active', b === btn));
      await refreshDeviceProfile(false);
      renderDeviceDialog();
      showToast(`Perfil de rendimiento: ${deviceReport.tierLabel}`);
    });
  });

  $('btn-help').addEventListener('click', () => $('help-dialog').showModal());
  $('btn-help-close').addEventListener('click', () => $('help-dialog').close());

  $('file-import').addEventListener('change', (e) => importImageFile(e.target.files[0]));
  $('file-import-fallback').addEventListener('change', (e) => importImageFile(e.target.files[0]));

  // Zoom chips
  document.querySelectorAll('.zoom-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      haptic(8);
      state.zoom = parseFloat(chip.dataset.zoom);
      syncProUI();
      applyCameraHardware();
    });
  });

  // Auto Pro button
  $('btn-auto-pro').addEventListener('click', () => {
    haptic(12);
    setAutoPro(!state.autoPro);
    if (state.autoPro && state.analysis) {
      applyPresetForMode(state.analysis.detectedEnv, true);
      showToast(`Auto Pro activado (${getPreset(state.photoMode).name})`);
    } else {
      showToast('Modo manual activo');
    }
  });

  // Mode pills
  document.querySelectorAll('#photo-modes .mode-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      haptic(10);
      setAutoPro(false);
      applyPresetForMode(pill.dataset.mode, false);
      buildFilterStrip($('filters-strip'), state.filter, state.filterCat, state.photoMode, onSelectLiveFilter);
      showToast(`${getPreset(state.photoMode).name} • Focal ${getPreset(state.photoMode).focalLabel}`);
    });
  });

  // Filter categories & strip
  const onSelectLiveFilter = (id) => {
    setAutoPro(false);
    state.filter = id;
    syncProUI();
  };
  buildFilterStrip($('filters-strip'), state.filter, 'all', state.photoMode, onSelectLiveFilter);

  document.querySelectorAll('#filter-cats .cat-chip').forEach((c) => {
    c.addEventListener('click', () => {
      state.filterCat = c.dataset.cat;
      document.querySelectorAll('#filter-cats .cat-chip').forEach((x) => x.classList.toggle('active', x === c));
      buildFilterStrip($('filters-strip'), state.filter, state.filterCat, state.photoMode, onSelectLiveFilter);
      refreshFilterThumbnails($('filters-strip'), camera.getFrameSource());
    });
  });

  $('filter-intensity').addEventListener('input', (e) => {
    state.filterIntensity = parseInt(e.target.value, 10);
    syncProUI();
  });

  // Drawers toggle
  $('btn-toggle-pro').addEventListener('click', () => {
    const open = $('drawer-pro').classList.contains('hidden');
    $('drawer-pro').classList.toggle('hidden', !open);
    $('drawer-filters').classList.add('hidden');
    $('btn-toggle-pro').classList.toggle('active', open);
    $('btn-toggle-filters').classList.remove('active');
  });

  $('btn-toggle-filters').addEventListener('click', () => {
    const open = $('drawer-filters').classList.contains('hidden');
    $('drawer-filters').classList.toggle('hidden', !open);
    $('drawer-pro').classList.add('hidden');
    $('btn-toggle-filters').classList.toggle('active', open);
    $('btn-toggle-pro').classList.remove('active');
    if (open) {
      buildFilterStrip($('filters-strip'), state.filter, state.filterCat, state.photoMode, onSelectLiveFilter);
      refreshFilterThumbnails($('filters-strip'), camera.getFrameSource());
    }
  });

  // Pro manual sliders (override Auto Pro)
  document.querySelectorAll('#drawer-pro input[data-param]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      setAutoPro(false);
      const key = e.target.dataset.param;
      state[key] = parseFloat(e.target.value);
      syncProUI();
      applyCameraHardware();
    });
  });

  // WB presets
  document.querySelectorAll('.wb-presets button').forEach((b) => {
    b.addEventListener('click', () => {
      setAutoPro(false);
      state.wb = parseInt(b.dataset.k, 10);
      syncProUI();
      applyCameraHardware();
      showToast(`Balance de blancos: ${state.wb}K`);
    });
  });

  $('btn-reset-pro').addEventListener('click', () => {
    setAutoPro(true);
    applyPresetForMode(state.photoMode, true);
    showToast('Parámetros restablecidos a Auto Pro');
  });

  // Shutter, Gallery, Switch Cam
  $('btn-shutter').addEventListener('click', capturePhoto);
  $('btn-gallery').addEventListener('click', () => {
    if (studio.hasPhoto) $('studio-modal').classList.remove('hidden');
    else showToast('Toma o importa una foto para abrir Estudio Pro');
  });

  $('btn-switch-cam').addEventListener('click', async () => {
    haptic(12);
    if (camera.demoMode) return showToast('Activa la cámara real para girar el lente');
    try {
      await camera.switchCamera();
      showToast(camera.facingMode === 'user' ? 'Cámara frontal' : 'Cámara trasera');
    } catch {
      showToast('No se encontró otra cámara');
    }
  });

  // Fallback
  $('btn-retry-camera').addEventListener('click', initCamera);
  $('btn-demo-mode').addEventListener('click', () => {
    camera.startDemoMode(state.photoMode);
    $('camera-fallback').classList.add('hidden');
    showToast('Modo Demo en vivo activado');
  });

  // --- Studio Pro Events ---
  $('btn-studio-close').addEventListener('click', () => $('studio-modal').classList.add('hidden'));
  $('btn-studio-save').addEventListener('click', () => saveOrSharePhoto(false));
  $('btn-studio-share').addEventListener('click', () => saveOrSharePhoto(true));

  $('btn-studio-undo').addEventListener('click', () => {
    if (studio.historyIdx > 0) {
      studio.historyIdx--;
      studio.opts = JSON.parse(JSON.stringify(studio.history[studio.historyIdx]));
      syncStudioUI();
      renderStudio();
    }
  });

  $('btn-studio-redo').addEventListener('click', () => {
    if (studio.historyIdx < studio.history.length - 1) {
      studio.historyIdx++;
      studio.opts = JSON.parse(JSON.stringify(studio.history[studio.historyIdx]));
      syncStudioUI();
      renderStudio();
    }
  });

  $('btn-studio-auto').addEventListener('click', () => {
    const det = analyzer.analyze(studio.workCanvas, 0.5, 0.5, state.photoMode);
    if (det?.adaptiveProfile) {
      Object.assign(studio.opts, det.adaptiveProfile);
      pushHistory();
      syncStudioUI();
      renderStudio();
      showToast('✦ Mejora Automática Pro aplicada');
    }
  });

  $('btn-studio-reset').addEventListener('click', () => {
    Object.assign(studio.opts, {
      filter: 'natural_pro', filterIntensity: 0, hdr: false, ev: 0, contrast: 0,
      shadows: 0, highlights: 0, whites: 0, blacks: 0, saturation: 0, vibrance: 0,
      warmth: 0, tint: 0, wb: 5200, sharpness: 0, clarity: 0, denoise: 0,
      vignette: 0, bokeh: 0, grain: 0, rotate: 0, perspV: 0, perspH: 0, castR: 1, castG: 1, castB: 1
    });
    pushHistory();
    syncStudioUI();
    renderStudio();
  });

  // Studio tabs
  document.querySelectorAll('.studio-tab').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.studio-tab').forEach((x) => x.classList.toggle('active', x === t));
      document.querySelectorAll('.studio-tab-panel').forEach((p) => p.classList.add('hidden'));
      $(`studio-tab-${t.dataset.tab}`).classList.remove('hidden');
    });
  });

  // Studio sliders
  document.querySelectorAll('#studio-modal input[data-st]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      studio.opts[e.target.dataset.st] = parseFloat(e.target.value);
      syncStudioUI();
      scheduleStudioRender();
    });
    inp.addEventListener('change', () => pushHistory());
  });

  $('st-filter-int').addEventListener('input', (e) => {
    studio.opts.filterIntensity = parseInt(e.target.value, 10);
    syncStudioUI();
    scheduleStudioRender();
  });
  $('st-filter-int').addEventListener('change', () => pushHistory());

  // Crop & Fix Color Cast
  document.querySelectorAll('#crop-ratios .ratio-chip').forEach((b) => {
    b.addEventListener('click', () => {
      studio.cropRatio = b.dataset.ratio;
      document.querySelectorAll('#crop-ratios .ratio-chip').forEach((x) => x.classList.toggle('active', x === b));
    });
  });

  $('btn-fix-cast').addEventListener('click', () => {
    const det = analyzer.analyze(studio.workCanvas, 0.5, 0.5, state.photoMode);
    if (!det) return;
    const avg = (det.avgR + det.avgG + det.avgB) / 3;
    studio.opts.castR = Math.max(0.82, Math.min(1.18, avg / Math.max(1, det.avgR)));
    studio.opts.castG = Math.max(0.82, Math.min(1.18, avg / Math.max(1, det.avgG)));
    studio.opts.castB = Math.max(0.82, Math.min(1.18, avg / Math.max(1, det.avgB)));
    pushHistory();
    renderStudio();
    showToast('Dominante de color neutralizada');
  });

  $('btn-apply-crop').addEventListener('click', () => {
    if (studio.cropRatio === 'free' && !studio.opts.rotate && !studio.opts.perspV && !studio.opts.perspH) {
      return showToast('Selecciona una proporción o ángulo primero');
    }
    const src = studio.fullCanvas;
    let cw = src.width;
    let ch = src.height;
    if (studio.cropRatio !== 'free') {
      const r = getAspectRatio(studio.cropRatio);
      if (cw / ch > r) cw = Math.round(ch * r);
      else ch = Math.round(cw / r);
    }
    const sx = Math.round((src.width - cw) * 0.5);
    const sy = Math.round((src.height - ch) * 0.5);
    const cropped = document.createElement('canvas');
    cropped.width = cw;
    cropped.height = ch;
    cropped.getContext('2d').drawImage(src, sx, sy, cw, ch, 0, 0, cw, ch);
    studio.fullCanvas = cropped;
    buildWorkingCopy(studio.fullCanvas);

    const beforeC = $('studio-before-canvas');
    beforeC.width = studio.workCanvas.width;
    beforeC.height = studio.workCanvas.height;
    beforeC.getContext('2d').drawImage(studio.workCanvas, 0, 0);

    studio.opts.rotate = 0;
    studio.opts.perspV = 0;
    studio.opts.perspH = 0;
    pushHistory();
    syncStudioUI();
    renderStudio();
    showToast(`Recorte ${studio.cropRatio} aplicado`);
  });

  // Recipes, Versions & Batch
  $('btn-recipe-save').addEventListener('click', () => {
    const name = prompt('Nombre de tu receta de edición:', `Mi Look ${loadRecipes().length + 1}`);
    if (!name) return;
    const list = loadRecipes();
    list.push({ name: name.trim(), opts: JSON.parse(JSON.stringify(studio.opts)) });
    saveRecipes(list);
    renderRecipesList();
    showToast(`Receta "${name}" guardada`);
  });

  $('btn-version-snap').addEventListener('click', () => {
    studio.versions.push(JSON.parse(JSON.stringify(studio.opts)));
    renderRecipesList();
    showToast(`Versión ${studio.versions.length} guardada para comparar`);
  });

  $('btn-batch').addEventListener('click', () => $('batch-files').click());
  $('batch-files').addEventListener('change', async (e) => {
    const files = [...(e.target.files || [])];
    if (!files.length) return;
    showToast(`Procesando lote de ${files.length} fotos…`, 2500);
    for (let i = 0; i < files.length; i++) {
      const bmp = await createImageBitmap(files[i], { imageOrientation: 'from-image' });
      const src = document.createElement('canvas');
      src.width = bmp.width;
      src.height = bmp.height;
      src.getContext('2d').drawImage(bmp, 0, 0);
      bmp.close();
      const out = document.createElement('canvas');
      renderEnhancedImage(src, out, studio.opts);
      await new Promise((res) =>
        out.toBlob((blob) => {
          downloadBlob(blob, `SpacecamPro_Lote_${i + 1}.jpg`);
          res();
        }, 'image/jpeg', 0.95)
      );
    }
    showToast(`Lote completado (${files.length} fotos)`);
  });

  // Before/After split slider
  const compare = $('compare-container');
  const clip = $('compare-before-clip');
  const div = $('compare-divider');
  let dragSplit = false;
  const moveSplit = (x) => {
    const r = compare.getBoundingClientRect();
    const pct = Math.max(4, Math.min(96, ((x - r.left) / r.width) * 100));
    clip.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    div.style.left = `${pct}%`;
  };
  compare.addEventListener('pointerdown', (e) => { dragSplit = true; compare.setPointerCapture(e.pointerId); moveSplit(e.clientX); });
  compare.addEventListener('pointermove', (e) => { if (dragSplit) moveSplit(e.clientX); });
  compare.addEventListener('pointerup', () => { dragSplit = false; });

  // Gyroscope horizon level
  window.addEventListener('deviceorientation', (e) => {
    if (typeof e.gamma !== 'number') return;
    const tilt = Math.max(-35, Math.min(35, e.gamma));
    const el = $('horizon-level');
    el.style.transform = `translate(-50%, -50%) rotate(${-tilt}deg)`;
    el.classList.toggle('level', Math.abs(tilt) <= 1.2);
  });

  // Re-acquire Wake Lock when returning to tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !camera.demoMode) {
      camera.requestWakeLock();
    }
  });
}

// --- Device Resources Diagnostics & Auto-Tuning ---
async function refreshDeviceProfile(notify = false) {
  deviceReport = await profiler.evaluate(camera.track, camera.capabilities);
  $('device-tier-badge').textContent = `⚙ ${deviceReport.tierLabel}`;
  if (notify) {
    const hdrTxt = deviceReport.sensor.hasHardwareHDR ? 'HDR real' : 'HDR IA';
    const photoTxt = deviceReport.tuning.useNativeTakePhoto ? 'Foto nativa' : `${deviceReport.tuning.idealVideoH}p`;
    showToast(`Celular ${deviceReport.tierLabel} (${deviceReport.score}/100) • ${photoTxt} • ${hdrTxt}`, 3000);
  }
  return deviceReport;
}

function renderDeviceDialog() {
  if (!deviceReport) return;
  const r = deviceReport;
  $('dev-score-line').textContent = `Perfil ${r.tierLabel} • Puntuación ${r.score}/100`;

  const hwCells = [
    ['CPU', `${r.hardware.cores} núcleos`],
    ['Memoria RAM', r.hardware.ramGB ? `${r.hardware.ramGB} GB` : 'Protegida (iOS)'],
    ['Velocidad imagen', `${r.hardware.benchMs} ms`],
    ['GPU', r.hardware.gpu.webgl2 ? 'WebGL2 Activo' : 'Canvas 2D'],
    ['Pantalla', `${r.hardware.screen} (${r.hardware.dpr}x)`],
    ['Batería / Lentes', `${r.hardware.battery.level}% • ${r.hardware.lenses.total} cam.`]
  ];
  $('dev-hw-grid').innerHTML = hwCells
    .map(([k, v]) => `<div class="dev-cell"><span>${k}</span><b>${v}</b></div>`)
    .join('');

  const s = r.sensor;
  const sensorCells = [
    ['Resolución máx.', `${s.maxSensorW}×${s.maxSensorH} (${s.megapixels}MP)`, true],
    ['Foto nativa sensor', s.hasImageCapture ? 'ImageCapture HD' : 'Frame optimizado', s.hasImageCapture],
    ['HDR 3 exposiciones', s.hasHardwareHDR ? 'Hardware real EV' : 'Fusión digital', s.hasHardwareHDR],
    ['Zoom', s.hasOpticalZoom ? `Sensor hasta ${s.maxZoom}x` : 'Digital 5x', s.hasOpticalZoom],
    ['Enfoque / ISO / WB', `${s.hasManualFocus ? 'MF' : 'AF'} • ${s.hasISO ? 'ISO' : 'Auto'} • ${s.hasManualWB ? 'WB' : 'Auto'}`, s.hasManualFocus || s.hasISO],
    ['Apilado Nocturno', `${r.tuning.nightStackFrames} tomas • Ráfaga ${r.tuning.burstFrames}`, true]
  ];
  $('dev-sensor-grid').innerHTML = sensorCells
    .map(([k, v, ok]) => `<div class="dev-cell"><span>${k}</span><b class="${ok ? 'ok' : 'sim'}">${v}</b></div>`)
    .join('');

  $('dev-tuning-summary').textContent = r.tuning.summary;
}

// --- Boot & Splash ---
async function initCamera() {
  try {
    // 1. Evaluar recursos del celular PRIMERO para elegir resolución óptima
    const preReport = await profiler.evaluate(null, {});
    await camera.start(camera.facingMode, preReport.tuning.idealVideoW, preReport.tuning.idealVideoH);
    $('camera-fallback').classList.add('hidden');
    // 2. Re-evaluar con las capacidades reales del sensor recién abierto
    await refreshDeviceProfile(true);
    applyCameraHardware();
  } catch (err) {
    await refreshDeviceProfile(false);
    $('fallback-title').textContent = 'Cámara no disponible aún';
    $('fallback-msg').textContent =
      err?.message ||
      'Permite la cámara (requiere HTTPS en móvil), prueba el Modo Demo o sube una foto para mejorarla en Estudio Pro.';
    $('camera-fallback').classList.remove('hidden');
  } finally {
    setTimeout(() => $('splash').classList.add('fade-out'), 450);
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

wireEvents();
applyPresetForMode('portrait', true);
initCamera();
requestAnimationFrame(liveLoop);
