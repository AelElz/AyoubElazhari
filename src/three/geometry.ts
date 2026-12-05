import * as THREE from "three";

type V2 = [number, number];

/** Five-point star outline, counter-clockwise, first tip pointing up (y-up space). */
export function starPoints(R = 1, ratio = 0.382, n = 5): V2[] {
  const pts: V2[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / n;
    const r = i % 2 ? R * ratio : R;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

/** Miter offset of a closed CCW polygon (positive d grows it). */
export function offsetPolygon(pts: V2[], d: number): V2[] {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const e1 = [p[0] - a[0], p[1] - a[1]];
    const e2 = [b[0] - p[0], b[1] - p[1]];
    const l1 = Math.hypot(e1[0], e1[1]);
    const l2 = Math.hypot(e2[0], e2[1]);
    const n1 = [e1[1] / l1, -e1[0] / l1];
    const n2 = [e2[1] / l2, -e2[0] / l2];
    const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k] as V2;
  });
}

/** Polygon with softly rounded corners as a THREE.Path/Shape. */
function roundedPath<T extends THREE.Path>(target: T, pts: V2[], radius: number): T {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const d1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const t1 = Math.min(radius / d1, 0.45);
    const t2 = Math.min(radius / d2, 0.45);
    const a: V2 = [p1[0] + (p0[0] - p1[0]) * t1, p1[1] + (p0[1] - p1[1]) * t1];
    const b: V2 = [p1[0] + (p2[0] - p1[0]) * t2, p1[1] + (p2[1] - p1[1]) * t2];
    if (i === 0) target.moveTo(a[0], a[1]);
    else target.lineTo(a[0], a[1]);
    target.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
  }
  target.closePath();
  return target;
}

export function roundedShape(pts: V2[], radius: number) {
  return roundedPath(new THREE.Shape(), pts, radius);
}

/**
 * The glass star used everywhere on the site: a bevelled body plus a thin
 * outline ring (the white border from the Figma star). Outer radius ≈ 1.
 */
export function createStarGeometries() {
  const base = starPoints(0.93);

  const body = new THREE.ExtrudeGeometry(roundedShape(base, 0.07), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 6,
    curveSegments: 10,
  });
  body.translate(0, 0, -0.06);
  body.computeVertexNormals();

  const ringShape = roundedShape(offsetPolygon(base, 0.1), 0.09);
  ringShape.holes.push(roundedPath(new THREE.Path(), offsetPolygon(base, 0.035), 0.07));
  const ring = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 10,
  });
  ring.translate(0, 0, -0.12);
  ring.computeVertexNormals();

  return { body, ring };
}

/** Flat rounded rectangle with 0..1 UVs, centred on the origin. */
export function roundedRectGeometry(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 8);
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - x) / w;
    uv[i * 2 + 1] = (pos.getY(i) - y) / h;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
