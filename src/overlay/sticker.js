// Hayvanı ekrana basar: yere düşen yumuşak gölge, beyaz çıkartma çerçevesi ve görüntünün kendisi.
import { VIEW_UNITS, FOOT } from './catgl.js';
const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, [A, a] = mk(), [B, b] = mk();
const tint = (c, g, img, s, col) => { if (c.width !== s) c.width = c.height = s; g.globalCompositeOperation = 'copy'; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, s, s); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s, s); };
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
// (x, y): ayakların bastığı nokta, q: tuvalin ekrandaki kenarı
export function sticker(g, img, x, y, q, { outline = true, shadow = true } = {}) {
  const X = x - q / 2, Y = y - q * (1 - FOOT / VIEW_UNITS); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (shadow) { tint(B, b, img, 72, '#1a2440'); g.save(); g.translate(x, y); g.transform(1, 0, -.62, .24, 0, 0); g.globalAlpha *= .26; g.drawImage(B, X - x, Y - y, q, q); g.restore(); }
  if (outline) { tint(A, a, img, img.width, '#fff'); const r = Math.max(1.6, q * .017); for (const [c, s] of DIRS) g.drawImage(A, X + c * r, Y + s * r, q, q); }
  g.drawImage(img, X, Y, q, q); }
