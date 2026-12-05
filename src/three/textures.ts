import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function done(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Soft rounded-rectangle drop shadow. */
export function shadowTexture() {
  const [c, g] = canvas(256, 256);
  g.shadowColor = "rgba(0,0,0,1)";
  g.shadowBlur = 34;
  g.shadowOffsetX = 1000;
  g.fillStyle = "#000";
  rr(g, 48 - 1000, 48, 160, 160, 26);
  g.fill();
  return done(c, false);
}

/** Elliptical contact shadow under the feet. */
export function contactShadowTexture() {
  const [c, g] = canvas(256, 128);
  const grad = g.createRadialGradient(128, 64, 4, 128, 64, 128);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.25)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.setTransform(1, 0, 0, 0.5, 0, 32);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return done(c, false);
}
