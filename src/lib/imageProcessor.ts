// src/lib/imageProcessor.ts

import type { Palette, ColorInfo } from '../types/color';

// ---------- утилиты ----------

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function invertHex(hex: string): string {
  const num = parseInt(hex.slice(1), 16);
  const inv = (0xffffff - num).toString(16).padStart(6, '0');
  return `#${inv}`;
}

// RGB -> HSL, чтобы понимать оттенок (hue)
function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s, l };
}

type Classified = {
  color: ColorInfo;
  isAccent: boolean;
  isMuted: boolean;
  isLight: boolean;
  isDark: boolean;
};

function classifyColor(hex: string): Classified {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : 1 - min / max; // 0..1
  const brightness = max / 255;                     // 0..1

  const isLight = brightness > 0.75;
  const isDark = brightness < 0.25;
  const isAccent = saturation > 0.45 && !isLight && !isDark;
  const isMuted = !isAccent && !isLight && !isDark;

  let name = 'Color';
  if (isAccent) name = 'Accent';
  else if (isLight) name = 'Light';
  else if (isDark) name = 'Dark';
  else if (isMuted) name = 'Muted';

  const color: ColorInfo = {
    hex,
    name,
    invertedHex: invertHex(hex),
  };

  return { color, isAccent, isMuted, isLight, isDark };
}

// расстояние между двумя цветами в RGB
function colorDistance(c1: { r: number; g: number; b: number }, c2: { r: number; g: number; b: number }): number {
  const dr = c1.r - c2.r;
  const dg = c1.g - c2.g;
  const db = c1.b - c2.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

// ---------- главная функция ----------

export async function extractPalette(imageUrl: string): Promise<Palette> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = imageUrl;

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject('Ошибка загрузки изображения');
  });

  // уменьшаем изображение для анализа
  const MAX_SIZE = 200;
  let w = img.width;
  let h = img.height;

  if (w > MAX_SIZE || h > MAX_SIZE) {
    if (w > h) {
      h = Math.round((h * MAX_SIZE) / w);
      w = MAX_SIZE;
    } else {
      w = Math.round((w * MAX_SIZE) / h);
      h = MAX_SIZE;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Ошибка контекста canvas');

  ctx.drawImage(img, 0, 0, w, h);

  const { data } = ctx.getImageData(0, 0, w, h);

  const QUANT = 32; // шаг квантования
  const buckets: Record<string, { count: number }> = {};
  const step = 8;   // пропускаем пиксели для скорости

  for (let i = 0; i < data.length; i += step) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a < 128) continue;

    const qr = Math.round(r / QUANT) * QUANT;
    const qg = Math.round(g / QUANT) * QUANT;
    const qb = Math.round(b / QUANT) * QUANT;

    const key = `${qr},${qg},${qb}`;
    if (!buckets[key]) buckets[key] = { count: 0 };
    buckets[key].count++;
  }

  const entries = Object.entries(buckets);
  if (!entries.length) {
    return {
      allColors: [],
      accentColors: [],
      mutedColors: [],
      lightColors: [],
      darkColors: [],
    };
  }

  // считаем score = count * (0.5 + saturation), плюс бонус для зелёных
  const scored = entries.map(([key, { count }]) => {
    const [rStr, gStr, bStr] = key.split(',');
    const r = Number(rStr);
    const g = Number(gStr);
    const b = Number(bStr);

    const hex = rgbToHex(r, g, b);

    const { h, s } = rgbToHsl(r, g, b); // оттенок и насыщенность

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const saturation = max === 0 ? 0 : 1 - min / max;

    let score = count * (0.5 + saturation);

    // бонус для зелёных (ёлка): hue примерно 80–160 градусов
    if (h >= 80 && h <= 160 && s > 0.25) {
      score *= 1.4;
    }

    return { key, count, hex, saturation, score, r, g, b };
  });

  // сортируем по score
  scored.sort((a, b) => b.score - a.score);

  // выбираем до 10 цветов, заботясь о разнообразии (не брать слишком похожие)
  const selected: typeof scored = [];
  const MIN_DIST = 40; // минимальная дистанция между цветами

  for (const item of scored) {
    if (selected.length === 0) {
      selected.push(item);
      continue;
    }

    const tooSimilar = selected.some((s) => {
      return (
        colorDistance(
          { r: s.r, g: s.g, b: s.b },
          { r: item.r, g: item.g, b: item.b },
        ) < MIN_DIST
      );
    });

    if (!tooSimilar) {
      selected.push(item);
    }

    if (selected.length >= 10) break;
  }

  // если набрали меньше 10 из-за фильтра разнообразия — добиваем из оставшихся
  if (selected.length < 10) {
    for (const item of scored) {
      if (!selected.includes(item)) {
        selected.push(item);
        if (selected.length >= 10) break;
      }
    }
  }

  const classified = selected.map((item) => classifyColor(item.hex));

  const allColors = classified.map((c) => c.color);
  const accentColors = classified.filter((c) => c.isAccent).map((c) => c.color);
  const mutedColors = classified.filter((c) => c.isMuted).map((c) => c.color);
  const lightColors = classified.filter((c) => c.isLight).map((c) => c.color);
  const darkColors = classified.filter((c) => c.isDark).map((c) => c.color);

  const palette: Palette = {
    allColors,
    accentColors,
    mutedColors,
    lightColors,
    darkColors,
  };

  return palette;
}
