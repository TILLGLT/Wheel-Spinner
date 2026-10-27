export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: "rainbow",
    name: "Rainbow",
    colors: ["#FF6B6B", "#FF9F43", "#FECA57", "#48DBFB", "#FF9FF3", "#54A0FF", "#5F27CD", "#01CBC6"],
  },
  {
    id: "sunset",
    name: "Sunset",
    colors: ["#FF6B35", "#F7C59F", "#EFEFD0", "#004E89", "#1A936F", "#88D498", "#C6DABF", "#F3E9D2"],
  },
  {
    id: "ocean",
    name: "Ocean",
    colors: ["#03045E", "#023E8A", "#0077B6", "#0096C7", "#00B4D8", "#48CAE4", "#90E0EF", "#ADE8F4"],
  },
  {
    id: "forest",
    name: "Forest",
    colors: ["#1B4332", "#2D6A4F", "#40916C", "#52B788", "#74C69D", "#95D5B2", "#B7E4C7", "#D8F3DC"],
  },
  {
    id: "monochrome",
    name: "Monochrome",
    colors: ["#2C2C2C", "#4A4A4A", "#626262", "#818181", "#9E9E9E", "#BDBDBD", "#D9D9D9", "#F0F0F0"],
  },
  {
    id: "pastel",
    name: "Pastel",
    colors: ["#FFB3BA", "#FFDFBA", "#FFFFBA", "#BAFFC9", "#BAE1FF", "#E8BAFF", "#FFBAF5", "#C9C9FF"],
  },
  {
    id: "neon",
    name: "Neon",
    colors: ["#FF006E", "#FB5607", "#FFBE0B", "#8338EC", "#3A86FF", "#06D6A0", "#F72585", "#4CC9F0"],
  },
  {
    id: "gold-silver",
    name: "Gold & Silver",
    colors: ["#FFD700", "#FFC200", "#C0C0C0", "#A8A9AD", "#B8860B", "#DAA520", "#808080", "#F5F5F5"],
  },
];

export function getSegmentColors(entries: string[], paletteId: string, monoColor?: string, customColors?: string[]): string[] {
  if (monoColor) {
    return entries.map(() => monoColor);
  }
  if (paletteId === "custom" && customColors && customColors.length > 0) {
    return entries.map((_, i) => customColors[i % customColors.length]);
  }
  const palette = COLOR_PALETTES.find((p) => p.id === paletteId) || COLOR_PALETTES[0];
  return entries.map((_, i) => palette.colors[i % palette.colors.length]);
}

export function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function describeDonutArc(cx: number, cy: number, outerR: number, innerR: number, startAngle: number, endAngle: number): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${innerEnd.x} ${innerEnd.y}`,
    "Z",
  ].join(" ");
}

export function getLabelPosition(cx: number, cy: number, r: number, startAngle: number, endAngle: number, innerR = 0) {
  const mid = (startAngle + endAngle) / 2;
  const labelR = innerR > 0 ? innerR + (r - innerR) * 0.6 : r * 0.65;
  return polarToCartesian(cx, cy, labelR, mid);
}

export function getLabelAngle(startAngle: number, endAngle: number): number {
  return (startAngle + endAngle) / 2 - 90;
}

export function encodeWheelToUrl(config: object): string {
  try {
    const json = JSON.stringify(config);
    return btoa(encodeURIComponent(json));
  } catch {
    return "";
  }
}

export function decodeWheelFromUrl(encoded: string): object | null {
  try {
    const json = decodeURIComponent(atob(encoded));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}
