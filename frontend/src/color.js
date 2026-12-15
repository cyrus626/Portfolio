// Turns the admin's accent colour into the values that drive the whole palette.
// CSS builds every background, border and text tone from --hue, so one pick re-themes the site.

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((v) => v + m);
}

function luminance([r, g, b]) {
  const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function themeFromHex(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const hue = Math.round(h);
  const k = s < 0.12 ? 0.12 : 1; // greys give a near-neutral palette
  // button colour is hsl(hue, 80%*k, 45%): pick white or dark text, whichever is readable
  const contrastWithWhite = 1.05 / (luminance(hslToRgb(hue, 0.8 * k, 0.45)) + 0.05);
  // light theme: darken the accent text until it reads clearly on the tinted backgrounds
  const bgLum = luminance(hslToRgb(hue, 0.7 * k, 0.96));
  let accentL = 0.4;
  while (accentL > 0.2 && (bgLum + 0.05) / (luminance(hslToRgb(hue, 0.72 * k, accentL)) + 0.05) < 4.5) {
    accentL -= 0.01;
  }
  return {
    hue,
    k,
    onAccent: contrastWithWhite >= 4.5 ? "#ffffff" : "#14101f",
    accentL: `${Math.round(accentL * 100)}%`,
  };
}
