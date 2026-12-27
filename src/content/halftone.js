const width = 510;
const height = 230;
const step = 4;
const verticalScale = 1.22;
const sourceMidY = 92;

// Draw one half of the emblem, then mirror the geometry about its spine.
// Coordinates are relative to the horizontal center; y is in viewBox units.
const arrow = [
  [109, 34], [71, 62], [34, 94], [31, 76], [9, 119],
  [59, 111], [43, 103], [77, 73],
];
const fragments = [
  [[107, 77], [96, 96], [70, 108], [53, 105], [76, 97]],
  [[20, 125], [27, 123], [46, 147], [36, 144]],
];
const innerAccent = [[19, 48], [14, 72], [15, 86]];

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[j];
    const [bx, by] = polygon[i];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

function nearPath(x, y, path, radius) {
  return path.some(([bx, by], i) => {
    if (!i) return false;
    const [ax, ay] = path[i - 1];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) <= radius;
  });
}

const dots = [];
for (let y = 34; y <= 150; y += step) {
  for (let x = -208; x <= 208; x += step) {
    const side = Math.abs(x) / 1.9;
    let size = 0;
    if (insidePolygon(side, y, arrow)) size = 1.85 - side / 125;
    else if (fragments.some((fragment) => insidePolygon(side, y, fragment))) size = 1.45 - side / 220;
    else if (nearPath(side, y, innerAccent, 1.45)) size = .82;
    if (size) dots.push({ x: width / 2 + x, y: height / 2 + (y - sourceMidY) * verticalScale, size });
  }
}

export const artwork = { width, height, dots };
