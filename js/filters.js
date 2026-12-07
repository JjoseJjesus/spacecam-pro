/**
 * SPACECAM PRO — Motor de 23 Filtros Cinematográficos y Pipeline de Procesado HD (filters.js)
 * Curvas tonales por canal, matrices de color 3x3, split-toning, halation/glow,
 * grano de película, denoise preservando bordes, vibrance protegiendo pieles,
 * nitidez en dos escalas (detalle + claridad), bokeh radial y viñeta.
 */

export const PRO_FILTERS = [
  // --- NATURALES ---
  {
    id: 'natural_pro',
    name: 'Natural Pro',
    cat: 'natural',
    css: { b: 1.01, c: 1.05, s: 1.05, sep: 0, hue: 0, g: 0 },
    curve: { r: [0, 128, 255], g: [0, 128, 255], b: [0, 128, 255] },
    matrix: [1.02, 0, 0, 0, 1.01, 0, 0, 0, 1.02],
    split: { sh: [0, 0, 0], hi: [0, 0, 0] },
    grain: 0, halation: 0, vignette: 4, bw: false
  },
  {
    id: 'vivido_limpio',
    name: 'Vívido Limpio',
    cat: 'natural',
    css: { b: 1.03, c: 1.14, s: 1.24, sep: 0.02, hue: 0, g: 0 },
    curve: { r: [0, 132, 255], g: [0, 130, 255], b: [0, 131, 255] },
    matrix: [1.10, -0.05, -0.05, -0.04, 1.09, -0.05, -0.04, -0.04, 1.09],
    split: { sh: [0, 2, 5], hi: [5, 3, 0] },
    grain: 0, halation: 0, vignette: 6, bw: false
  },
  {
    id: 'piel_suave',
    name: 'Piel Suave',
    cat: 'natural',
    css: { b: 1.04, c: 1.02, s: 0.98, sep: 0.08, hue: -2, g: 0 },
    curve: { r: [6, 134, 252], g: [5, 130, 250], b: [4, 125, 246] },
    matrix: [1.04, 0.02, -0.02, 0, 1.01, 0, -0.02, 0.01, 0.97],
    split: { sh: [4, 2, 0], hi: [8, 4, 2] },
    grain: 3, halation: 10, vignette: 10, bw: false
  },
  {
    id: 'matte_elegante',
    name: 'Matte Elegante',
    cat: 'natural',
    css: { b: 1.03, c: 0.95, s: 0.94, sep: 0.08, hue: 0, g: 0 },
    curve: { r: [22, 126, 242], g: [20, 125, 240], b: [24, 128, 238] },
    matrix: [1.0, 0.02, 0, 0, 0.98, 0.02, 0.02, 0, 0.98],
    split: { sh: [8, 6, 14], hi: [8, 6, 0] },
    grain: 6, halation: 8, vignette: 12, bw: false
  },

  // --- CINE ---
  {
    id: 'teal_orange',
    name: 'Teal & Orange',
    cat: 'cine',
    css: { b: 1.0, c: 1.18, s: 1.18, sep: 0.08, hue: -6, g: 0 },
    curve: { r: [0, 132, 255], g: [2, 128, 250], b: [10, 124, 242] },
    matrix: [1.14, 0.02, -0.10, -0.04, 1.02, 0.02, -0.08, 0.06, 1.08],
    split: { sh: [-14, 12, 24], hi: [24, 10, -14] },
    grain: 8, halation: 12, vignette: 18, bw: false
  },
  {
    id: 'blockbuster',
    name: 'Blockbuster',
    cat: 'cine',
    css: { b: 0.99, c: 1.24, s: 1.12, sep: 0.04, hue: -3, g: 0 },
    curve: { r: [0, 126, 255], g: [0, 126, 252], b: [6, 129, 250] },
    matrix: [1.10, -0.02, -0.06, -0.02, 1.04, -0.02, -0.04, 0.04, 1.08],
    split: { sh: [-10, 6, 18], hi: [16, 10, -6] },
    grain: 6, halation: 8, vignette: 20, bw: false
  },
  {
    id: 'nordico_frio',
    name: 'Nórdico Frío',
    cat: 'cine',
    css: { b: 1.02, c: 1.10, s: 0.86, sep: 0, hue: 8, g: 0 },
    curve: { r: [4, 122, 246], g: [6, 128, 250], b: [12, 136, 255] },
    matrix: [0.92, 0.02, 0.04, 0, 1.0, 0.02, 0.02, 0.04, 1.08],
    split: { sh: [-8, 6, 18], hi: [-4, 4, 10] },
    grain: 5, halation: 4, vignette: 14, bw: false
  },
  {
    id: 'neo_noir',
    name: 'Neo-Noir',
    cat: 'cine',
    css: { b: 0.95, c: 1.32, s: 0.88, sep: 0, hue: 12, g: 0 },
    curve: { r: [0, 114, 252], g: [0, 118, 252], b: [8, 128, 255] },
    matrix: [0.96, 0, 0.06, -0.04, 0.98, 0.06, 0.04, 0.02, 1.12],
    split: { sh: [-10, 4, 22], hi: [14, -4, 18] },
    grain: 14, halation: 18, vignette: 28, bw: false
  },

  // --- PELÍCULA ANALÓGICA ---
  {
    id: 'kodak_portra',
    name: 'Kodak Portra',
    cat: 'pelicula',
    css: { b: 1.04, c: 1.06, s: 1.10, sep: 0.14, hue: -3, g: 0 },
    curve: { r: [10, 134, 252], g: [8, 130, 249], b: [8, 124, 242] },
    matrix: [1.06, 0.03, -0.04, 0, 1.02, -0.01, -0.02, 0.02, 0.96],
    split: { sh: [4, 4, 8], hi: [14, 8, -4] },
    grain: 10, halation: 14, vignette: 10, bw: false
  },
  {
    id: 'fuji_pro',
    name: 'Fuji Classic',
    cat: 'pelicula',
    css: { b: 1.02, c: 1.10, s: 1.08, sep: 0.03, hue: 5, g: 0 },
    curve: { r: [6, 124, 248], g: [8, 132, 252], b: [10, 130, 250] },
    matrix: [0.97, 0.03, 0, -0.02, 1.06, 0.02, 0, 0.04, 1.02],
    split: { sh: [-8, 10, 10], hi: [4, 6, 0] },
    grain: 10, halation: 8, vignette: 10, bw: false
  },
  {
    id: 'ektar_100',
    name: 'Ektar 100',
    cat: 'pelicula',
    css: { b: 1.02, c: 1.18, s: 1.32, sep: 0.06, hue: -2, g: 0 },
    curve: { r: [0, 134, 255], g: [0, 128, 255], b: [0, 128, 255] },
    matrix: [1.16, -0.04, -0.06, -0.04, 1.08, -0.04, -0.04, -0.02, 1.10],
    split: { sh: [-4, 2, 10], hi: [14, 4, -4] },
    grain: 8, halation: 10, vignette: 12, bw: false
  },
  {
    id: 'tri_x',
    name: 'Tri-X 400',
    cat: 'pelicula',
    css: { b: 1.0, c: 1.34, s: 0, sep: 0, hue: 0, g: 1 },
    curve: { r: [4, 122, 255], g: [4, 122, 255], b: [4, 122, 255] },
    matrix: [0.34, 0.56, 0.10, 0.34, 0.56, 0.10, 0.34, 0.56, 0.10],
    split: { sh: [0, 0, 0], hi: [2, 2, 0] },
    grain: 24, halation: 6, vignette: 16, bw: true
  },
  {
    id: 'polaroid',
    name: 'Polaroid',
    cat: 'pelicula',
    css: { b: 1.04, c: 0.98, s: 0.96, sep: 0.18, hue: 4, g: 0 },
    curve: { r: [18, 128, 244], g: [16, 130, 244], b: [20, 122, 234] },
    matrix: [1.02, 0.04, -0.02, 0.02, 1.02, 0, 0, 0.04, 0.92],
    split: { sh: [-4, 10, 12], hi: [16, 12, -8] },
    grain: 14, halation: 18, vignette: 18, bw: false
  },
  {
    id: 'sepia_vintage',
    name: 'Sepia Vintage',
    cat: 'pelicula',
    css: { b: 1.02, c: 1.08, s: 0.45, sep: 0.72, hue: -4, g: 0 },
    curve: { r: [14, 136, 248], g: [10, 124, 236], b: [6, 104, 210] },
    matrix: [0.45, 0.68, 0.16, 0.38, 0.60, 0.14, 0.28, 0.44, 0.12],
    split: { sh: [10, 4, -8], hi: [18, 10, -10] },
    grain: 18, halation: 10, vignette: 24, bw: false
  },

  // --- BLANCO Y NEGRO ---
  {
    id: 'bn_alto',
    name: 'B/N Contraste',
    cat: 'bn',
    css: { b: 1.0, c: 1.42, s: 0, sep: 0, hue: 0, g: 1 },
    curve: { r: [0, 120, 255], g: [0, 120, 255], b: [0, 120, 255] },
    matrix: [0.36, 0.56, 0.08, 0.36, 0.56, 0.08, 0.36, 0.56, 0.08],
    split: { sh: [0, 0, 0], hi: [0, 0, 0] },
    grain: 10, halation: 0, vignette: 20, bw: true
  },
  {
    id: 'bn_suave',
    name: 'B/N Suave',
    cat: 'bn',
    css: { b: 1.04, c: 1.04, s: 0, sep: 0, hue: 0, g: 1 },
    curve: { r: [16, 130, 245], g: [16, 130, 245], b: [16, 130, 245] },
    matrix: [0.28, 0.60, 0.12, 0.28, 0.60, 0.12, 0.28, 0.60, 0.12],
    split: { sh: [2, 2, 4], hi: [4, 3, 0] },
    grain: 6, halation: 8, vignette: 10, bw: true
  },
  {
    id: 'bn_infrarrojo',
    name: 'Infrarrojo',
    cat: 'bn',
    css: { b: 1.05, c: 1.38, s: 0, sep: 0, hue: 0, g: 1 },
    curve: { r: [0, 126, 255], g: [0, 126, 255], b: [0, 126, 255] },
    // Infrared look: bright foliage (high green), dramatic dark skies (negative blue)
    matrix: [0.25, 1.05, -0.30, 0.25, 1.05, -0.30, 0.25, 1.05, -0.30],
    split: { sh: [0, 0, 0], hi: [4, 4, 4] },
    grain: 12, halation: 16, vignette: 18, bw: true
  },

  // --- POR ENTORNO ---
  {
    id: 'comida_apetitosa',
    name: 'Comida Pop',
    cat: 'entorno',
    css: { b: 1.04, c: 1.14, s: 1.28, sep: 0.08, hue: -2, g: 0 },
    curve: { r: [4, 136, 255], g: [4, 130, 253], b: [2, 122, 245] },
    matrix: [1.14, 0.02, -0.06, -0.02, 1.06, -0.04, -0.06, 0, 0.98],
    split: { sh: [6, 2, -4], hi: [14, 8, -6] },
    grain: 0, halation: 6, vignette: 16, bw: false
  },
  {
    id: 'paisaje_epico',
    name: 'Paisaje Épico',
    cat: 'entorno',
    css: { b: 1.02, c: 1.18, s: 1.24, sep: 0.03, hue: 0, g: 0 },
    curve: { r: [0, 130, 255], g: [0, 132, 255], b: [2, 134, 255] },
    matrix: [1.08, -0.02, -0.04, -0.02, 1.10, -0.02, -0.04, 0.02, 1.10],
    split: { sh: [-6, 4, 10], hi: [10, 6, -4] },
    grain: 0, halation: 4, vignette: 10, bw: false
  },
  {
    id: 'noche_neon',
    name: 'Noche Neón',
    cat: 'entorno',
    css: { b: 1.06, c: 1.22, s: 1.20, sep: 0, hue: 6, g: 0 },
    curve: { r: [4, 126, 255], g: [4, 128, 255], b: [12, 136, 255] },
    matrix: [1.06, -0.02, 0.04, -0.02, 1.04, 0.04, 0.04, 0.04, 1.14],
    split: { sh: [-12, 6, 24], hi: [18, -2, 16] },
    grain: 4, halation: 18, vignette: 16, bw: false
  },
  {
    id: 'producto_catalogo',
    name: 'Catálogo Pro',
    cat: 'entorno',
    css: { b: 1.04, c: 1.12, s: 1.04, sep: 0, hue: 0, g: 0 },
    curve: { r: [0, 130, 255], g: [0, 130, 255], b: [0, 130, 255] },
    matrix: [1.03, -0.01, -0.01, -0.01, 1.03, -0.01, -0.01, -0.01, 1.03],
    split: { sh: [0, 0, 0], hi: [2, 2, 2] },
    grain: 0, halation: 0, vignette: 4, bw: false
  },
  {
    id: 'urbano_moody',
    name: 'Urbano Moody',
    cat: 'entorno',
    css: { b: 0.98, c: 1.22, s: 0.92, sep: 0.04, hue: -2, g: 0 },
    curve: { r: [6, 120, 248], g: [6, 122, 248], b: [10, 126, 250] },
    matrix: [1.04, 0, -0.04, -0.02, 1.0, 0.02, -0.02, 0.04, 1.06],
    split: { sh: [-8, 6, 14], hi: [12, 6, -4] },
    grain: 12, halation: 8, vignette: 22, bw: false
  },
  {
    id: 'hora_dorada',
    name: 'Hora Dorada',
    cat: 'entorno',
    css: { b: 1.04, c: 1.10, s: 1.22, sep: 0.22, hue: -5, g: 0 },
    curve: { r: [8, 138, 255], g: [6, 130, 250], b: [2, 118, 236] },
    matrix: [1.14, 0.04, -0.08, 0, 1.04, -0.04, -0.06, 0, 0.90],
    split: { sh: [6, 2, -2], hi: [24, 12, -14] },
    grain: 6, halation: 18, vignette: 14, bw: false
  }
];

const ENV_RECOMMENDATIONS = {
  portrait: ['kodak_portra', 'piel_suave', 'matte_elegante'],
  landscape: ['paisaje_epico', 'ektar_100', 'vivido_limpio'],
  night: ['noche_neon', 'neo_noir', 'teal_orange'],
  food: ['comida_apetitosa', 'hora_dorada', 'vivido_limpio'],
  product: ['producto_catalogo', 'natural_pro', 'matte_elegante'],
  street: ['urbano_moody', 'teal_orange', 'tri_x'],
  macro: ['vivido_limpio', 'ektar_100', 'fuji_pro'],
  backlight: ['natural_pro', 'hora_dorada', 'kodak_portra'],
  golden: ['hora_dorada', 'kodak_portra', 'polaroid'],
  document: ['natural_pro', 'bn_alto', 'producto_catalogo'],
  pets: ['vivido_limpio', 'kodak_portra', 'natural_pro'],
  sports: ['blockbuster', 'vivido_limpio', 'urbano_moody'],
  warm_indoor: ['piel_suave', 'natural_pro', 'fuji_pro'],
  cool_indoor: ['kodak_portra', 'hora_dorada', 'natural_pro']
};

export function getFilterById(id) {
  return PRO_FILTERS.find((f) => f.id === id) || PRO_FILTERS[0];
}

export function getRecommendedFilters(envId) {
  return ENV_RECOMMENDATIONS[envId] || ENV_RECOMMENDATIONS.portrait;
}

/**
 * Fast GPU-accelerated CSS preview string for >=24–60fps live camera viewfinder
 */
export function buildLivePreviewFilter(state) {
  const f = getFilterById(state.filter);
  const k = (state.filterIntensity ?? 85) / 100;

  const evGain = Math.pow(2, (state.ev || 0) * 0.45);
  const shadowBoost = 1 + Math.max(0, state.shadows || 0) * 0.0024;
  const hdrBoost = state.hdr ? 1.03 : 1.0;

  const brightness = (1 + (f.css.b - 1) * k) * evGain * shadowBoost * hdrBoost;
  const contrast =
    (1 + (f.css.c - 1) * k) *
    (1 + ((state.contrast || 0) + (state.clarity || 0) * 0.25) * 0.007) *
    (state.hdr ? 1.04 : 1.0);

  const satBase = 1 + (f.css.s - 1) * k;
  const saturate = Math.max(0, satBase * (1 + ((state.saturation || 0) + (state.vibrance || 0) * 0.5) * 0.009));

  const wbOffset = ((state.wb || 5200) - 5200) / 2300 + (state.warmth || 0) / 60;
  const sepia = Math.max(0, Math.min(0.75, f.css.sep * k + Math.max(0, wbOffset * 0.24)));
  const hue = f.css.hue * k + (wbOffset < 0 ? wbOffset * 14 : -wbOffset * 4) + (state.tint || 0) * 0.4;
  const grayscale = f.css.g * k;

  return `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)}) saturate(${saturate.toFixed(3)}) sepia(${sepia.toFixed(3)}) hue-rotate(${hue.toFixed(1)}deg) grayscale(${grayscale.toFixed(3)})`;
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Build 256-entry 3-point quadratic Bezier LUT for per-channel tone curves
 */
function buildCurveLUT([p0, p1, p2]) {
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const inv = 1 - t;
    const val = inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
    lut[i] = clamp255(val);
  }
  return lut;
}

/**
 * Full-resolution computational photography pipeline:
 * 1. Edge-preserving denoise
 * 2. White balance (Kelvin + Tint)
 * 3. Exposure (EV)
 * 4. Tonal curve (Shadows, Highlights, Whites, Blacks)
 * 5. Contrast
 * 6. Color (3x3 Matrix + Per-channel curve + Split-toning + Skin-safe Vibrance + Saturation)
 * 7. Dual-scale Sharpening (Fine Detail + Clarity)
 * 8. Radial Bokeh (preserving AF focus area)
 * 9. Halation / Soft Glow
 * 10. Vignette
 * 11. Organic Film Grain
 */
export function renderEnhancedImage(sourceCanvas, targetCanvas, opts) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, h);

  // Apply optional rotation / perspective before pixel pass if requested in Studio
  const rotateDeg = opts.rotate || 0;
  const perspV = opts.perspV || 0;
  const perspH = opts.perspH || 0;
  if (rotateDeg !== 0 || perspV !== 0 || perspH !== 0) {
    ctx.save();
    const rad = (rotateDeg * Math.PI) / 180;
    const scaleBoost = 1 + Math.abs(Math.sin(rad)) * 0.22 + (Math.abs(perspV) + Math.abs(perspH)) * 0.005;
    ctx.translate(w * 0.5, h * 0.5);
    ctx.transform(1, perspV * 0.003, perspH * 0.003, 1, 0, 0);
    ctx.rotate(rad);
    ctx.scale(scaleBoost, scaleBoost);
    ctx.drawImage(sourceCanvas, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(sourceCanvas, 0, 0, w, h);
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 1. Edge-preserving bilateral-like denoise (fast 3x3 luminance-weighted)
  const denoiseAmt = (opts.denoise || 0) / 100;
  if (denoiseAmt > 0.06) {
    const src = new Uint8ClampedArray(d);
    const thresh = 22 + denoiseAmt * 38;
    const blend = denoiseAmt * 0.65;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        const cR = src[idx], cG = src[idx + 1], cB = src[idx + 2];
        let sR = cR, sG = cG, sB = cB, weight = 1;
        const neighbors = [idx - 4, idx + 4, idx - w * 4, idx + w * 4];
        for (let n = 0; n < 4; n++) {
          const ni = neighbors[n];
          const diff = Math.abs(src[ni] - cR) + Math.abs(src[ni + 1] - cG) + Math.abs(src[ni + 2] - cB);
          if (diff < thresh * 3) {
            sR += src[ni];
            sG += src[ni + 1];
            sB += src[ni + 2];
            weight++;
          }
        }
        d[idx] = cR + (sR / weight - cR) * blend;
        d[idx + 1] = cG + (sG / weight - cG) * blend;
        d[idx + 2] = cB + (sB / weight - cB) * blend;
      }
    }
  }

  const filter = getFilterById(opts.filter || 'natural_pro');
  const k = (opts.filterIntensity ?? 85) / 100;
  const lutR = buildCurveLUT(filter.curve.r);
  const lutG = buildCurveLUT(filter.curve.g);
  const lutB = buildCurveLUT(filter.curve.b);
  const m = filter.matrix;

  // Parameters
  const evMult = Math.pow(2, (opts.ev || 0) * 0.56);
  const wbWarm = (((opts.wb || 5200) - 5200) / 2200) * 26 + (opts.warmth || 0);
  const tint = opts.tint || 0;

  const shadowsAmt = ((opts.shadows || 0) + (opts.hdr ? 20 : 0)) / 100;
  const highlightsAmt = ((opts.highlights || 0) + (opts.hdr ? -20 : 0)) / 100;
  const whitesAmt = (opts.whites || 0) / 100;
  const blacksAmt = (opts.blacks || 0) / 100;

  const contrastAmt = (opts.contrast || 0) / 100;
  const contrastFactor = (1 + contrastAmt) / Math.max(0.25, 1 - contrastAmt * 0.5);

  const satMult = Math.max(0, 1 + (opts.saturation || 0) / 100);
  const vibranceAmt = (opts.vibrance || 0) / 100;

  const castR = opts.castR || 1;
  const castG = opts.castG || 1;
  const castB = opts.castB || 1;

  // 2–6. Per-pixel WB -> Exposure -> Tone Curve -> Contrast -> Color Matrix & Vibrance
  for (let i = 0; i < d.length; i += 4) {
    // 2. White balance + cast removal
    let r = d[i] * castR + wbWarm * 0.92;
    let g = d[i + 1] * castG + wbWarm * 0.14 + tint * 0.85;
    let b = d[i + 2] * castB - wbWarm * 0.92 - tint * 0.25;

    // 3. Exposure
    r *= evMult;
    g *= evMult;
    b *= evMult;

    // 4. Tonal Curve (Shadows, Highlights, Whites, Blacks)
    const luma = Math.max(0, Math.min(1, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255));
    if (shadowsAmt !== 0) {
      const sw = Math.pow(1 - luma, 2.1);
      const lift = shadowsAmt * 66 * sw;
      r += lift; g += lift; b += lift;
    }
    if (highlightsAmt !== 0) {
      const hw = Math.pow(luma, 2.1);
      const pull = highlightsAmt * 62 * hw;
      r += pull; g += pull; b += pull;
    }
    if (whitesAmt !== 0 && luma > 0.65) {
      const ww = (luma - 0.65) / 0.35;
      const push = whitesAmt * 42 * ww;
      r += push; g += push; b += push;
    }
    if (blacksAmt !== 0 && luma < 0.32) {
      const bw = (0.32 - luma) / 0.32;
      const push = blacksAmt * 42 * bw;
      r += push; g += push; b += push;
    }

    // 5. Contrast
    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    // 6a. Filter 3x3 Color Matrix + Per-Channel Curve + Split-Toning (blended by intensity k)
    if (k > 0.01) {
      const cr = clamp255(r);
      const cg = clamp255(g);
      const cb = clamp255(b);

      let fr = lutR[cr | 0];
      let fg = lutG[cg | 0];
      let fb = lutB[cb | 0];

      const mr = m[0] * fr + m[1] * fg + m[2] * fb;
      const mg = m[3] * fr + m[4] * fg + m[5] * fb;
      const mb = m[6] * fr + m[7] * fg + m[8] * fb;

      // Split toning
      const fluma = Math.max(0, Math.min(1, (0.2126 * mr + 0.7152 * mg + 0.0722 * mb) / 255));
      const shW = Math.max(0, 1 - fluma * 1.5);
      const hiW = Math.max(0, (fluma - 0.35) * 1.45);

      const sr = mr + filter.split.sh[0] * shW + filter.split.hi[0] * hiW;
      const sg = mg + filter.split.sh[1] * shW + filter.split.hi[1] * hiW;
      const sb = mb + filter.split.sh[2] * shW + filter.split.hi[2] * hiW;

      r = r * (1 - k) + sr * k;
      g = g * (1 - k) + sg * k;
      b = b * (1 - k) + sb * k;
    }

    // 6b. Vibrance (boosts muted colors while protecting skin tones!) + Saturation
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const curSat = maxC > 1 ? (maxC - minC) / maxC : 0;
    const isSkinLike = r > g && g > b && (r - b) > 15 && r > 75;
    const vibBoost = vibranceAmt * (1 - curSat) * (isSkinLike ? 0.35 : 1.0);
    const totalSat = Math.max(0, satMult + vibBoost);

    const newLuma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = newLuma + (r - newLuma) * totalSat;
    g = newLuma + (g - newLuma) * totalSat;
    b = newLuma + (b - newLuma) * totalSat;

    d[i] = clamp255(r);
    d[i + 1] = clamp255(g);
    d[i + 2] = clamp255(b);
  }

  // 7. Dual-scale Sharpening (Fine Detail 3x3 + Clarity wider micro-contrast)
  const fineAmt = (opts.sharpness || 0) / 100;
  const clarityAmt = (opts.clarity || 0) / 100;
  if (fineAmt > 0.04 || clarityAmt > 0.04) {
    const src = new Uint8ClampedArray(d);
    const fineK = fineAmt * 0.85;
    const clarK = clarityAmt * 0.48;
    const step = 3; // wider radius for clarity
    for (let y = step; y < h - step; y++) {
      for (let x = step; x < w - step; x++) {
        const idx = (y * w + x) * 4;
        const u1 = idx - w * 4, d1 = idx + w * 4, l1 = idx - 4, r1 = idx + 4;
        const u3 = idx - w * 4 * step, d3 = idx + w * 4 * step, l3 = idx - 4 * step, r3 = idx + 4 * step;
        for (let c = 0; c < 3; c++) {
          const v = src[idx + c];
          let outV = v;
          if (fineK > 0.02) {
            const avg1 = (src[u1 + c] + src[d1 + c] + src[l1 + c] + src[r1 + c]) * 0.25;
            outV += (v - avg1) * fineK;
          }
          if (clarK > 0.02) {
            const avg3 = (src[u3 + c] + src[d3 + c] + src[l3 + c] + src[r3 + c]) * 0.25;
            outV += (v - avg3) * clarK;
          }
          d[idx + c] = clamp255(outV);
        }
      }
    }
  }

  // 11 (pre-putImageData). Organic Film Grain (combines user grain + filter grain)
  const grainTotal = Math.min(60, (opts.grain || 0) + filter.grain * k);
  if (grainTotal > 1) {
    const strength = grainTotal * 0.65;
    for (let i = 0; i < d.length; i += 4) {
      const noise = (Math.random() - 0.5) * strength;
      d[i] = clamp255(d[i] + noise);
      d[i + 1] = clamp255(d[i + 1] + noise);
      d[i + 2] = clamp255(d[i + 2] + noise);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 8. Portrait Radial Bokeh (depth-of-field simulation preserving focused region)
  const bokeh = opts.bokeh || 0;
  if (bokeh > 4) {
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = w;
    blurCanvas.height = h;
    const bCtx = blurCanvas.getContext('2d');
    const blurPx = Math.max(2, Math.round((bokeh / 100) * Math.min(w, h) * 0.024));
    bCtx.filter = `blur(${blurPx}px)`;
    bCtx.drawImage(targetCanvas, 0, 0);

    const fx = (opts.focusX ?? 0.5) * w;
    const fy = (opts.focusY ?? 0.5) * h;
    const innerR = Math.min(w, h) * 0.25;
    const outerR = Math.max(w, h) * 0.62;

    bCtx.globalCompositeOperation = 'destination-out';
    const maskGrad = bCtx.createRadialGradient(fx, fy, innerR, fx, fy, outerR);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    bCtx.fillStyle = maskGrad;
    bCtx.fillRect(0, 0, w, h);

    ctx.drawImage(blurCanvas, 0, 0);
  }

  // 9. Halation / Soft Glow (cinematic bloom on bright highlights)
  const halation = filter.halation * k;
  if (halation > 3) {
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = Math.max(64, Math.round(w / 4));
    glowCanvas.height = Math.max(64, Math.round(h / 4));
    const gCtx = glowCanvas.getContext('2d');
    gCtx.filter = 'blur(6px) brightness(1.15) contrast(1.4)';
    gCtx.drawImage(targetCanvas, 0, 0, glowCanvas.width, glowCanvas.height);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.28, (halation / 100) * 0.85);
    ctx.drawImage(glowCanvas, 0, 0, w, h);
    ctx.restore();
  }

  // 10. Cinematic Vignette
  const vignette = Math.min(85, (opts.vignette || 0) + filter.vignette * k * 0.6);
  if (vignette > 2) {
    const grad = ctx.createRadialGradient(
      w * 0.5, h * 0.5, Math.min(w, h) * 0.34,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.78, (vignette / 100) * 0.78).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

/**
 * Multi-frame Night Stacking (averages 6–10 frames with motion-rejection blending to slash noise)
 */
export function stackFramesDenoise(frameCanvases, targetCanvas) {
  if (!frameCanvases.length) return;
  const w = frameCanvases[0].width;
  const h = frameCanvases[0].height;
  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });

  const baseData = frameCanvases[0].getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const len = baseData.length;
  const accR = new Float32Array(len / 4);
  const accG = new Float32Array(len / 4);
  const accB = new Float32Array(len / 4);
  const accW = new Float32Array(len / 4);

  for (let p = 0, i = 0; i < len; i += 4, p++) {
    accR[p] = baseData[i];
    accG[p] = baseData[i + 1];
    accB[p] = baseData[i + 2];
    accW[p] = 1;
  }

  for (let f = 1; f < frameCanvases.length; f++) {
    const d = frameCanvases[f].getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    for (let p = 0, i = 0; i < len; i += 4, p++) {
      // Motion-rejection weight: ignore pixels that moved significantly to prevent ghosting
      const diff = Math.abs(d[i] - baseData[i]) + Math.abs(d[i + 1] - baseData[i + 1]) + Math.abs(d[i + 2] - baseData[i + 2]);
      const weight = diff < 65 ? 1 : diff < 120 ? 0.35 : 0;
      if (weight > 0) {
        accR[p] += d[i] * weight;
        accG[p] += d[i + 1] * weight;
        accB[p] += d[i + 2] * weight;
        accW[p] += weight;
      }
    }
  }

  const out = ctx.createImageData(w, h);
  for (let p = 0, i = 0; i < len; i += 4, p++) {
    const wgt = accW[p] || 1;
    out.data[i] = accR[p] / wgt;
    out.data[i + 1] = accG[p] / wgt;
    out.data[i + 2] = accB[p] / wgt;
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}

/**
 * Simulated 3-Exposure HDR Fusion (under / normal / over exposure local tone mapping)
 */
export function fuseHdrExposures(sourceCanvas, targetCanvas) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  const src = sourceCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
  const d = src.data;
  const out = ctx.createImageData(w, h);
  const dst = out.data;

  // Well-exposedness Gaussian fusion across 3 virtual exposures (0.55x, 1.0x, 1.75x)
  const gains = [0.58, 1.0, 1.72];
  for (let i = 0; i < d.length; i += 4) {
    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
    for (let k = 0; k < 3; k++) {
      const g = gains[k];
      const er = Math.min(255, d[i] * g) / 255;
      const eg = Math.min(255, d[i + 1] * g) / 255;
      const eb = Math.min(255, d[i + 2] * g) / 255;
      const luma = 0.2126 * er + 0.7152 * eg + 0.0722 * eb;
      // Prefer tones near mid-gray (0.5)
      const weight = Math.exp(-Math.pow(luma - 0.5, 2) / 0.08) + 0.02;
      rSum += er * weight;
      gSum += eg * weight;
      bSum += eb * weight;
      wSum += weight;
    }
    dst[i] = clamp255((rSum / wSum) * 255);
    dst[i + 1] = clamp255((gSum / wSum) * 255);
    dst[i + 2] = clamp255((bSum / wSum) * 255);
    dst[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}

/**
 * Fusión HDR real de 3 tomas horquilladas por hardware (-1 EV, 0 EV, +1 EV)
 * Usa ponderación tipo Mertens (buena exposición + saturación) para conservar luces y sombras reales.
 */
export function fuseRealHdrFrames(frameCanvases, targetCanvas) {
  if (!frameCanvases || frameCanvases.length < 2) return;
  const w = frameCanvases[0].width;
  const h = frameCanvases[0].height;
  targetCanvas.width = w;
  targetCanvas.height = h;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });

  const datas = frameCanvases.map((c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data);
  const len = datas[0].length;
  const out = ctx.createImageData(w, h);
  const dst = out.data;

  for (let i = 0; i < len; i += 4) {
    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
    for (let f = 0; f < datas.length; f++) {
      const r = datas[f][i] / 255;
      const g = datas[f][i + 1] / 255;
      const b = datas[f][i + 2] / 255;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const wellExp = Math.exp(-Math.pow(luma - 0.5, 2) / 0.075);
      const mean = (r + g + b) / 3;
      const sat = Math.sqrt(((r - mean) ** 2 + (g - mean) ** 2 + (b - mean) ** 2) / 3);
      const weight = wellExp * (0.7 + sat * 0.6) + 0.015;
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      wSum += weight;
    }
    dst[i] = clamp255((rSum / wSum) * 255);
    dst[i + 1] = clamp255((gSum / wSum) * 255);
    dst[i + 2] = clamp255((bSum / wSum) * 255);
    dst[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}
