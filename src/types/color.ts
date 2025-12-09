// src/types/color.ts
export interface ColorInfo {
  hex: string;
  name: string;
  invertedHex?: string;
}

export interface Palette {
  allColors: ColorInfo[];
  accentColors: ColorInfo[];
  mutedColors: ColorInfo[];
  lightColors: ColorInfo[];
  darkColors: ColorInfo[];
}
