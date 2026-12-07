/**
 * SPACECAM PRO — Motor de Análisis de Entorno, Histéresis y Presets por Focal (analyzer.js)
 * Analiza frames reducidos (~160px) cada 400–500 ms:
 * luminancia, desviación, p5/p95, histograma, Kelvin gray-world, saturación,
 * nitidez Laplaciana, densidad de bordes, piel, cielo, vegetación, comida cálida y movimiento.
 */

export const ENV_PRESETS = {
  portrait: {
    id: 'portrait',
    name: 'Retrato',
    zoom: 2,
    focalLabel: '2x (~50-85mm)',
    filter: 'kodak_portra',
    filterIntensity: 80,
    ev: 0.05,
    contrast: 4,
    shadows: 15,
    highlights: -10,
    whites: 4,
    blacks: -2,
    saturation: -4,
    vibrance: 8,
    warmth: 4,
    tint: 2,
    wb: 5300,
    sharpness: 20,
    clarity: 6,
    bokeh: 45,
    vignette: 12,
    grain: 5,
    denoise: 12,
    hdr: false,
    wbStrength: 0.4,
    advice: 'Usa 2x para proporciones favorecedoras y coloca la luz suave a 45° del rostro.'
  },
  landscape: {
    id: 'landscape',
    name: 'Paisaje',
    zoom: 1,
    focalLabel: '1x Gran angular',
    filter: 'paisaje_epico',
    filterIntensity: 82,
    ev: 0,
    contrast: 14,
    shadows: 25,
    highlights: -25,
    whites: 8,
    blacks: -6,
    saturation: 18,
    vibrance: 18,
    warmth: 2,
    tint: 0,
    wb: 5400,
    sharpness: 45,
    clarity: 35,
    bokeh: 0,
    vignette: 10,
    grain: 0,
    denoise: 5,
    hdr: true,
    wbStrength: 0.7,
    advice: 'Alinea el horizonte con el nivel verde y usa la regla de tercios para cielo o primer plano.'
  },
  night: {
    id: 'night',
    name: 'Nocturna',
    zoom: 1,
    focalLabel: '1x Luminoso',
    filter: 'noche_neon',
    filterIntensity: 78,
    ev: 0.35,
    contrast: 10,
    shadows: 45,
    highlights: -20,
    whites: 6,
    blacks: -8,
    saturation: 6,
    vibrance: 14,
    warmth: -4,
    tint: 2,
    wb: 4600,
    sharpness: 28,
    clarity: 18,
    bokeh: 0,
    vignette: 14,
    grain: 0,
    denoise: 45,
    hdr: true,
    stackFrames: 8,
    wbStrength: 0.55,
    advice: 'Apoya el móvil o usa trípode: Spacecam apilará 8 tomas para eliminar ruido nocturno.'
  },
  food: {
    id: 'food',
    name: 'Comida',
    zoom: 1.5,
    focalLabel: '1.5x Detalle',
    filter: 'comida_apetitosa',
    filterIntensity: 85,
    ev: 0.1,
    contrast: 10,
    shadows: 18,
    highlights: -12,
    whites: 6,
    blacks: -4,
    saturation: 20,
    vibrance: 18,
    warmth: 8,
    tint: 2,
    wb: 5600,
    sharpness: 40,
    clarity: 25,
    bokeh: 22,
    vignette: 20,
    grain: 0,
    denoise: 5,
    hdr: false,
    wbStrength: 0.35,
    advice: 'Busca luz lateral natural de ventana, evita el flash directo y dispara a 45° o cenital.'
  },
  product: {
    id: 'product',
    name: 'Producto',
    zoom: 2,
    focalLabel: '2x Sin distorsión',
    filter: 'producto_catalogo',
    filterIntensity: 75,
    ev: 0.15,
    contrast: 12,
    shadows: 14,
    highlights: -8,
    whites: 14,
    blacks: -4,
    saturation: 4,
    vibrance: 8,
    warmth: 0,
    tint: 0,
    wb: 5200,
    sharpness: 50,
    clarity: 30,
    bokeh: 15,
    vignette: 6,
    grain: 0,
    denoise: 10,
    hdr: false,
    wbStrength: 0.9,
    advice: 'Usa fondo limpio blanco/gris uniforme y centra el objeto con la cuadrícula.'
  },
  street: {
    id: 'street',
    name: 'Urbano',
    zoom: 1,
    focalLabel: '1x Calle',
    filter: 'urbano_moody',
    filterIntensity: 82,
    ev: -0.05,
    contrast: 18,
    shadows: 12,
    highlights: -16,
    whites: 8,
    blacks: -12,
    saturation: 4,
    vibrance: 12,
    warmth: -2,
    tint: 0,
    wb: 5100,
    sharpness: 40,
    clarity: 30,
    bokeh: 0,
    vignette: 18,
    grain: 10,
    denoise: 5,
    hdr: true,
    wbStrength: 0.65,
    advice: 'Aprovecha líneas diagonales de arquitectura y activa Ráfaga para capturar movimiento urbano.'
  },
  macro: {
    id: 'macro',
    name: 'Macro',
    zoom: 2,
    focalLabel: '2x Cercano',
    filter: 'vivido_limpio',
    filterIntensity: 80,
    ev: 0.05,
    contrast: 14,
    shadows: 12,
    highlights: -10,
    whites: 6,
    blacks: -4,
    saturation: 12,
    vibrance: 16,
    warmth: 2,
    tint: 0,
    wb: 5300,
    sharpness: 65,
    clarity: 35,
    bokeh: 30,
    vignette: 12,
    grain: 0,
    denoise: 5,
    hdr: false,
    wbStrength: 0.65,
    advice: 'Respeta la distancia mínima de enfoque (~8–12 cm) y activa AF+ para clavar el foco.'
  },
  backlight: {
    id: 'backlight',
    name: 'Contraluz',
    zoom: 1,
    focalLabel: '1x HDR',
    filter: 'natural_pro',
    filterIntensity: 75,
    ev: 0.25,
    contrast: 8,
    shadows: 55,
    highlights: -48,
    whites: -6,
    blacks: 6,
    saturation: 8,
    vibrance: 16,
    warmth: 4,
    tint: 0,
    wb: 5300,
    sharpness: 32,
    clarity: 22,
    bokeh: 0,
    vignette: 8,
    grain: 0,
    denoise: 15,
    hdr: true,
    hdrFrames: 3,
    wbStrength: 0.6,
    advice: 'Contraluz detectado: fusión HDR de 3 exposiciones activa para rescatar sombras sin quemar el fondo.'
  },
  golden: {
    id: 'golden',
    name: 'Hora dorada',
    zoom: 1.5,
    focalLabel: '1.5x Cálido',
    filter: 'hora_dorada',
    filterIntensity: 85,
    ev: -0.1,
    contrast: 10,
    shadows: 20,
    highlights: -35,
    whites: -4,
    blacks: -4,
    saturation: 14,
    vibrance: 18,
    warmth: 12,
    tint: 4,
    wb: 5800,
    sharpness: 32,
    clarity: 20,
    bokeh: 15,
    vignette: 14,
    grain: 6,
    denoise: 5,
    hdr: true,
    wbStrength: 0.25,
    advice: 'Protege las altas luces del cielo para conservar degradados dorados y naranjas.'
  },
  document: {
    id: 'document',
    name: 'Documento',
    zoom: 1,
    focalLabel: '1x Plano',
    filter: 'natural_pro',
    filterIntensity: 60,
    ev: 0.25,
    contrast: 36,
    shadows: 20,
    highlights: 10,
    whites: 28,
    blacks: -22,
    saturation: -45,
    vibrance: 0,
    warmth: 0,
    tint: 0,
    wb: 5200,
    sharpness: 75,
    clarity: 50,
    bokeh: 0,
    vignette: 0,
    grain: 0,
    denoise: 10,
    hdr: false,
    wbStrength: 0.95,
    advice: 'Alinea el móvil paralelo al papel y usa Recorte → Perspectiva en Estudio Pro si quedó inclinado.'
  },
  pets: {
    id: 'pets',
    name: 'Mascotas',
    zoom: 1.5,
    focalLabel: '1.5x Rápido',
    filter: 'vivido_limpio',
    filterIntensity: 78,
    ev: 0.05,
    contrast: 10,
    shadows: 18,
    highlights: -10,
    whites: 6,
    blacks: -4,
    saturation: 8,
    vibrance: 14,
    warmth: 4,
    tint: 0,
    wb: 5300,
    sharpness: 48,
    clarity: 26,
    bokeh: 28,
    vignette: 10,
    grain: 0,
    denoise: 8,
    hdr: false,
    wbStrength: 0.6,
    advice: 'Baja a la altura de sus ojos, enfoca al rostro y usa Ráfaga para congelar expresiones.'
  },
  sports: {
    id: 'sports',
    name: 'Acción',
    zoom: 2,
    focalLabel: '2x Acción',
    filter: 'blockbuster',
    filterIntensity: 76,
    ev: 0,
    contrast: 16,
    shadows: 14,
    highlights: -14,
    whites: 8,
    blacks: -8,
    saturation: 10,
    vibrance: 14,
    warmth: 0,
    tint: 0,
    wb: 5200,
    sharpness: 52,
    clarity: 32,
    bokeh: 0,
    vignette: 10,
    grain: 0,
    denoise: 5,
    hdr: false,
    wbStrength: 0.7,
    advice: 'Activa Ráfaga (RÁF) y sigue el sujeto con un barrido suave para congelar la acción.'
  },
  warm_indoor: {
    id: 'warm_indoor',
    name: 'Interior cálido',
    zoom: 1,
    focalLabel: '1x Interior',
    filter: 'piel_suave',
    filterIntensity: 72,
    ev: 0.15,
    contrast: 8,
    shadows: 24,
    highlights: -15,
    whites: 4,
    blacks: -4,
    saturation: -4,
    vibrance: 10,
    warmth: -10,
    tint: 0,
    wb: 4300,
    sharpness: 30,
    clarity: 16,
    bokeh: 12,
    vignette: 10,
    grain: 4,
    denoise: 18,
    hdr: true,
    wbStrength: 0.75,
    advice: 'Luz tungsteno cálida detectada: neutralizando amarillos sin perder ambiente acogedor.'
  },
  cool_indoor: {
    id: 'cool_indoor',
    name: 'Interior LED frío',
    zoom: 1,
    focalLabel: '1x Interior',
    filter: 'natural_pro',
    filterIntensity: 75,
    ev: 0.1,
    contrast: 10,
    shadows: 18,
    highlights: -10,
    whites: 6,
    blacks: -4,
    saturation: 4,
    vibrance: 12,
    warmth: 10,
    tint: 4,
    wb: 5900,
    sharpness: 32,
    clarity: 18,
    bokeh: 10,
    vignette: 8,
    grain: 0,
    denoise: 12,
    hdr: false,
    wbStrength: 0.75,
    advice: 'Luz LED/fluorescente fría detectada: compensando tono azulado para pieles más sanas.'
  }
};

export function getPreset(modeId) {
  return ENV_PRESETS[modeId] || ENV_PRESETS.portrait;
}

export class SceneAnalyzer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 160;
    this.canvas.height = 120;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    this.prevGray = null;
    this.ema = {
      avgLuma: 118,
      contrastStd: 48,
      p5: 25,
      p95: 220,
      kelvin: 5200,
      avgSat: 0.28,
      focusScore: 60,
      motion: 0
    };

    // Hysteresis state to avoid flickering mode switches
    this.stableEnv = 'portrait';
    this.candidateEnv = 'portrait';
    this.candidateStreak = 0;
  }

  _smooth(key, value, alpha = 0.32) {
    this.ema[key] = this.ema[key] * (1 - alpha) + value * alpha;
    return this.ema[key];
  }

  analyze(source, focusX = 0.5, focusY = 0.5, activeMode = 'portrait') {
    const w = this.canvas.width;
    const h = this.canvas.height;
    try {
      this.ctx.drawImage(source, 0, 0, w, h);
    } catch {
      return null;
    }

    const img = this.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const total = w * h;
    const gray = new Float32Array(total);
    const hist256 = new Uint32Array(256);
    const hist64 = new Uint32Array(64);

    let sumLuma = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumSat = 0;
    let skinCount = 0;
    let skyCount = 0;
    let vegCount = 0;
    let warmFoodCount = 0;
    let upperThirdPixels = 0;

    for (let y = 0, p = 0; y < h; y++) {
      const isTopThird = y < h * 0.34;
      for (let x = 0; x < w; x++, p++) {
        const i = p * 4;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];

        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        gray[p] = luma;
        sumLuma += luma;
        sumR += r;
        sumG += g;
        sumB += b;

        const li = Math.min(255, Math.max(0, luma | 0));
        hist256[li]++;
        hist64[li >> 2]++;

        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        sumSat += sat;

        // Skin tone detection (YCbCr chrominance model)
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (luma > 45 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173) {
          skinCount++;
        }

        // Sky detection (upper third blue or bright sky)
        if (isTopThird) {
          upperThirdPixels++;
          if ((b > r + 14 && b > 105 && luma > 95) || (luma > 205 && sat < 0.22)) {
            skyCount++;
          }
        }

        // Vegetation detection (green dominance)
        if (g > r + 10 && g > b + 8 && g > 48 && sat > 0.16) {
          vegCount++;
        }

        // Warm saturated dominance (food / sunset)
        if (r > g + 8 && r > b + 28 && sat > 0.32 && luma > 55) {
          warmFoodCount++;
        }
      }
    }

    const rawAvgLuma = sumLuma / total;
    const rawAvgSat = sumSat / total;

    // Percentiles p5 and p95
    const target5 = total * 0.05;
    const target95 = total * 0.95;
    let acc = 0;
    let rawP5 = 0;
    let rawP95 = 255;
    let found5 = false;
    for (let i = 0; i < 256; i++) {
      acc += hist256[i];
      if (!found5 && acc >= target5) {
        rawP5 = i;
        found5 = true;
      }
      if (acc >= target95) {
        rawP95 = i;
        break;
      }
    }

    // Contrast standard deviation
    let varSum = 0;
    for (let p = 0; p < total; p += 2) {
      const diff = gray[p] - rawAvgLuma;
      varSum += diff * diff;
    }
    const rawContrastStd = Math.sqrt(varSum / (total / 2));

    // Gray-world color temperature (Kelvin)
    const avgR = sumR / total;
    const avgG = sumG / total;
    const avgB = Math.max(1, sumB / total);
    const rbRatio = avgR / avgB;
    const rawKelvin = Math.max(2600, Math.min(8200, 5200 - (rbRatio - 1.02) * 3100));

    // Edge density (Sobel-like across whole frame) + Laplacian sharpness around AF point
    let edgeHits = 0;
    for (let y = 1; y < h - 1; y += 2) {
      for (let x = 1; x < w - 1; x += 2) {
        const idx = y * w + x;
        const grad = Math.abs(gray[idx + 1] - gray[idx - 1]) + Math.abs(gray[idx + w] - gray[idx - w]);
        if (grad > 38) edgeHits++;
      }
    }
    const edgeDensity = edgeHits / ((w / 2) * (h / 2));

    const cx = Math.round(focusX * w);
    const cy = Math.round(focusY * h);
    const rad = 24;
    const x0 = Math.max(1, cx - rad);
    const x1 = Math.min(w - 2, cx + rad);
    const y0 = Math.max(1, cy - rad);
    const y1 = Math.min(h - 2, cy + rad);

    let lapSum = 0;
    let lapSq = 0;
    let lapN = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const idx = y * w + x;
        const lap = gray[idx - 1] + gray[idx + 1] + gray[idx - w] + gray[idx + w] - 4 * gray[idx];
        lapSum += lap;
        lapSq += lap * lap;
        lapN++;
      }
    }
    const lapMean = lapSum / Math.max(1, lapN);
    const lapVar = Math.max(0, lapSq / Math.max(1, lapN) - lapMean * lapMean);
    const rawFocus = Math.min(100, Math.round(Math.log1p(lapVar) * 14.2));

    // Inter-frame motion / shake detection
    let rawMotion = 0;
    if (this.prevGray && this.prevGray.length === total) {
      let diffSum = 0;
      for (let p = 0; p < total; p += 4) {
        diffSum += Math.abs(gray[p] - this.prevGray[p]);
      }
      rawMotion = diffSum / (total / 4);
    }
    this.prevGray = gray;

    // Ratios
    const skinRatio = skinCount / total;
    const skyRatio = skyCount / Math.max(1, upperThirdPixels);
    const vegRatio = vegCount / total;
    const warmFoodRatio = warmFoodCount / total;

    // Smooth metrics with moving average (EMA)
    const avgLuma = Math.round(this._smooth('avgLuma', rawAvgLuma));
    const contrastStd = Math.round(this._smooth('contrastStd', rawContrastStd));
    const p5 = Math.round(this._smooth('p5', rawP5));
    const p95 = Math.round(this._smooth('p95', rawP95));
    const kelvin = Math.round(this._smooth('kelvin', rawKelvin));
    const avgSat = this._smooth('avgSat', rawAvgSat);
    const focusScore = Math.round(this._smooth('focusScore', rawFocus, 0.38));
    const motion = this._smooth('motion', rawMotion, 0.45);

    // Environment classification (14 environments)
    let detected = 'street';
    if (avgLuma < 56 || (p95 < 130 && avgLuma < 72)) {
      detected = 'night';
    } else if (p5 < 24 && p95 > 236 && contrastStd > 62) {
      detected = 'backlight';
    } else if (motion > 14) {
      detected = 'sports';
    } else if (avgLuma > 158 && avgSat < 0.14 && edgeDensity > 0.16 && contrastStd > 32) {
      detected = 'document';
    } else if (skinRatio > 0.14 && avgLuma > 60) {
      detected = 'portrait';
    } else if (warmFoodRatio > 0.24 && skyRatio > 0.25 && kelvin < 4600) {
      detected = 'golden';
    } else if (skyRatio > 0.34 || (vegRatio > 0.22 && skyRatio > 0.14)) {
      detected = 'landscape';
    } else if (warmFoodRatio > 0.28 && avgSat > 0.34 && skyRatio < 0.15) {
      detected = 'food';
    } else if (avgLuma > 145 && avgSat < 0.18 && edgeDensity < 0.12) {
      detected = 'product';
    } else if (edgeDensity > 0.24 && focusScore > 76 && avgLuma > 75) {
      detected = 'macro';
    } else if (kelvin < 4100 && avgLuma < 145) {
      detected = 'warm_indoor';
    } else if (kelvin > 6300 && avgLuma < 145 && skyRatio < 0.2) {
      detected = 'cool_indoor';
    } else if (motion > 7 && skinRatio > 0.05 && avgSat > 0.2) {
      detected = 'pets';
    }

    // Hysteresis: require 3 consecutive detections before changing stableEnv
    if (detected === this.candidateEnv) {
      this.candidateStreak++;
      if (this.candidateStreak >= 3) {
        this.stableEnv = detected;
      }
    } else {
      this.candidateEnv = detected;
      this.candidateStreak = 1;
    }

    const focusState = focusScore >= 66 ? 'sharp' : focusScore >= 42 ? 'medium' : 'soft';
    const focusLabel = focusState === 'sharp' ? 'Nítido' : focusState === 'medium' ? 'Aceptable' : 'Suave';
    const lightLabel =
      avgLuma < 60 ? 'Muy baja' : avgLuma < 95 ? 'Baja' : avgLuma > 185 ? 'Muy alta' : 'Óptima';
    const isShaking = motion > 9.5;

    const metrics = {
      avgLuma,
      contrastStd,
      p5,
      p95,
      kelvin,
      avgSat,
      focusScore,
      focusState,
      focusLabel,
      lightLabel,
      edgeDensity,
      skinRatio,
      skyRatio,
      vegRatio,
      warmFoodRatio,
      motion,
      isShaking,
      avgR,
      avgG,
      avgB,
      detectedEnv: this.stableEnv,
      histogram: hist64
    };

    const adaptiveProfile = this.computeAdaptiveProfile(metrics, activeMode);
    const suggestions = this.buildSuggestions(metrics, activeMode, adaptiveProfile);

    return {
      ...metrics,
      adaptiveProfile,
      suggestions,
      gray,
      rgba: d,
      sampleW: w,
      sampleH: h
    };
  }

  /**
   * Adaptive correction layered on top of the active environment preset:
   * - Exposure toward ~46% mean luminance (117/255)
   * - Lift shadows when p5 is crushed
   * - Pull highlights when p95 > 0.90 (230/255)
   * - Color cast correction scaled by mode's wbStrength
   * - Boost contrast if scene is flat
   */
  computeAdaptiveProfile(metrics, modeId) {
    const base = { ...getPreset(modeId) };

    // 1. Target ~46% luminance (117)
    const targetLuma = 117;
    const lumaErr = (targetLuma - metrics.avgLuma) / 128; // -1..+1
    const evAdjust = Math.max(-0.85, Math.min(0.85, lumaErr * 0.95));
    base.ev = Number(Math.max(-1.6, Math.min(1.6, (base.ev || 0) + evAdjust)).toFixed(2));

    // 2. Shadow lift if p5 is very low
    if (metrics.p5 < 24) {
      const lift = Math.round(((24 - metrics.p5) / 24) * 32);
      base.shadows = Math.min(85, (base.shadows || 0) + lift);
    }

    // 3. Highlight recovery if p95 > 0.90 (230)
    if (metrics.p95 > 230) {
      const pull = Math.round(((metrics.p95 - 230) / 25) * 34);
      base.highlights = Math.max(-80, (base.highlights || 0) - pull);
      base.hdr = true;
    }

    // 4. Adaptive White Balance cast correction (gentler on food/portrait/golden)
    const wbStrength = base.wbStrength ?? 0.6;
    const kelvinDiff = 5200 - metrics.kelvin;
    const adaptiveWb = Math.round(5200 + kelvinDiff * wbStrength * 0.55);
    base.wb = Math.max(3000, Math.min(7200, Math.round(adaptiveWb / 100) * 100));

    // 5. Flat scene contrast boost
    if (metrics.contrastStd < 38) {
      const boost = Math.round(((38 - metrics.contrastStd) / 38) * 18);
      base.contrast = Math.min(45, (base.contrast || 0) + boost);
      base.clarity = Math.min(60, (base.clarity || 0) + Math.round(boost * 0.7));
    }

    return base;
  }

  buildSuggestions(metrics, activeMode, adaptive) {
    const preset = getPreset(activeMode);
    const items = [];

    // Recommended focal length chip
    items.push({
      id: `focal-${activeMode}`,
      icon: '🔭',
      label: `Focal ${preset.name}: ${preset.focalLabel}`,
      actionText: `${preset.zoom}x`,
      patch: { zoom: preset.zoom }
    });

    // Detected environment mismatch suggestion
    if (metrics.detectedEnv !== activeMode && ENV_PRESETS[metrics.detectedEnv]) {
      const detPreset = ENV_PRESETS[metrics.detectedEnv];
      items.push({
        id: `switch-${metrics.detectedEnv}`,
        icon: '✦',
        label: `Entorno detectado: ${detPreset.name}`,
        actionText: 'Cambiar',
        patch: { switchMode: metrics.detectedEnv }
      });
    }

    // Shake warning for night / low light
    if (metrics.isShaking && (activeMode === 'night' || metrics.avgLuma < 80)) {
      items.push({
        id: 'shake-timer',
        icon: '⏱️',
        label: 'Movimiento detectado: usar temporizador 3s',
        actionText: '3s',
        patch: { timer: 3 }
      });
    }

    // Highlight clipping warning
    if (metrics.p95 > 235) {
      items.push({
        id: 'clip-hdr',
        icon: '☀',
        label: 'Altas luces al límite: activar HDR + Zebras',
        actionText: 'Proteger',
        patch: { hdr: true, highlights: adaptive.highlights, zebra: true }
      });
    }

    // Soft focus assistance
    if (metrics.focusState === 'soft') {
      items.push({
        id: 'focus-aid',
        icon: '🎯',
        label: 'Enfoque suave: activar Focus Peaking',
        actionText: 'AF+',
        patch: { peaking: true, sharpness: Math.min(80, preset.sharpness + 20) }
      });
    }

    // Mode-specific filter suggestion
    items.push({
      id: `filter-${preset.filter}`,
      icon: '🎞️',
      label: `Look ideal ${preset.name}`,
      actionText: 'Aplicar',
      patch: { filter: preset.filter, filterIntensity: preset.filterIntensity }
    });

    return items;
  }

  drawHistogram(canvas, bins) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    let maxV = 1;
    for (let i = 1; i < bins.length - 1; i++) {
      if (bins[i] > maxV) maxV = bins[i];
    }

    const barW = w / bins.length;
    for (let i = 0; i < bins.length; i++) {
      const barH = Math.min(h, (bins[i] / maxV) * h);
      ctx.fillStyle = i >= 61 ? 'rgba(239,68,68,0.85)' : i <= 2 ? 'rgba(99,102,241,0.8)' : 'rgba(93,224,255,0.8)';
      ctx.fillRect(i * barW, h - barH, Math.max(1, barW - 0.25), barH);
    }
  }

  drawFocusPeaking(targetCanvas, gray, w, h) {
    if (targetCanvas.width !== w || targetCanvas.height !== h) {
      targetCanvas.width = w;
      targetCanvas.height = h;
    }
    const ctx = targetCanvas.getContext('2d');
    const out = ctx.createImageData(w, h);
    const dst = out.data;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const edge =
          Math.abs(gray[idx + 1] - gray[idx - 1]) + Math.abs(gray[idx + w] - gray[idx - w]);
        if (edge > 42) {
          const p = idx * 4;
          dst[p] = 93;
          dst[p + 1] = 245;
          dst[p + 2] = 195;
          dst[p + 3] = Math.min(230, edge * 2.4);
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  drawZebras(targetCanvas, gray, w, h) {
    if (targetCanvas.width !== w || targetCanvas.height !== h) {
      targetCanvas.width = w;
      targetCanvas.height = h;
    }
    const ctx = targetCanvas.getContext('2d');
    const out = ctx.createImageData(w, h);
    const dst = out.data;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (gray[idx] >= 242 && ((x + y) % 6 < 3)) {
          const p = idx * 4;
          dst[p] = 255;
          dst[p + 1] = 75;
          dst[p + 2] = 75;
          dst[p + 3] = 200;
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }
}
