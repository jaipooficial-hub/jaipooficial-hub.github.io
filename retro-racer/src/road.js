// Road segments and perspective adapted from simondiep/retro-racer/src/road.js.
// All actors use road-relative x and the same tangent-aligned camera.
import { RUMBLE_LENGTH, SEGMENT_LENGTH, TOTAL_SEGMENTS, ROAD_WIDTH,
  CAMERA_BACK, CAMERA_HEIGHT, LAP_LENGTH, HORIZON } from './config.js?v=controles1';

// [start metre, end metre, new tangent]. Cosine easing gives zero curvature
// at both ends of every bend, with real straight sections between bends.
export const BENDS = [
  [180, 450, 0.38], [760, 1100, -0.28], [1450, 1780, 0.25],
  [2200, 2520, -0.36], [2900, 3240, 0.3], [3600, 3900, -0.24],
  [4240, 4570, 0]
];
// Smooth humps return to flat ground with continuous height, grade and curvature.
// The crests can unload the suspension at high speed; no invisible jump trigger.
export const HILLS = [
  [480, 680, 6], [1180, 1390, 5], [1830, 2050, 7],
  [2690, 2900, 6], [3420, 3650, 8], [4040, 4250, 6]
];
export function elevationAt(z) {
  z %= LAP_LENGTH;
  for (const [start, end, amplitude] of HILLS) {
    if (z <= start || z >= end) continue;
    const k = Math.PI / (end - start), t = (z - start) * k;
    const sin = Math.sin(t), cos = Math.cos(t);
    return { height: amplitude * sin ** 4,
      grade: 4 * amplitude * k * sin ** 3 * cos,
      curvature: 4 * amplitude * k * k * (3 * sin * sin * cos * cos - sin ** 4) };
  }
  return { height: 0, grade: 0, curvature: 0 };
}
function roadInLap(z) {
  let center = 0, heading = 0, end = 0;
  for (const [start, finish, target] of BENDS) {
    if (z <= start) return { center: center + heading * (z - end), heading, curvature: 0 };
    center += heading * (start - end);
    const length = finish - start, t = Math.min(1, (z - start) / length), delta = target - heading;
    const integral = length * (t / 2 - Math.sin(Math.PI * t) / (2 * Math.PI));
    if (z < finish) return {
      center: center + heading * (z - start) + delta * integral,
      heading: heading + delta * (1 - Math.cos(Math.PI * t)) / 2,
      curvature: delta * Math.PI * Math.sin(Math.PI * t) / (2 * length)
    };
    center += heading * length + delta * length / 2;
    heading = target; end = finish;
  }
  return { center: center + heading * (z - end), heading, curvature: 0 };
}
// The final straight ends parallel to the first but at a different lateral
// position. Carry that offset forward so the camera never jumps at the seam.
const lapOffset = roadInLap(LAP_LENGTH).center;
export function roadAt(z) {
  const lap = Math.floor(z / LAP_LENGTH);
  const point = roadInLap(z - lap * LAP_LENGTH);
  point.center += lap * lapOffset;
  return point;
}
export function createRoadSegments() {
  return Array.from({ length: TOTAL_SEGMENTS }, (_, n) => {
    const showLaneStripe = Math.floor(n / RUMBLE_LENGTH) % 2;
    return { index: n, z1: n * SEGMENT_LENGTH, z2: (n + 1) * SEGMENT_LENGTH,
      showLaneStripe, grassColor: showLaneStripe ? '#31a478' : '#309c73',
      roadColor: showLaneStripe ? '#454660' : '#42445d',
      rumbleColor: showLaneStripe ? '#fff2d6' : '#ed3955' };
  });
}
export function createProjection(playerX, currentZ, width = 320, height = 240) {
  const origin = roadAt(currentZ), ground = elevationAt(currentZ).height;
  const horizon = Math.round(height * HORIZON / 240);
  const tyreY = height - Math.max(12, Math.round(height * .065));
  const halfRoad = Math.min(width * .58, height * .95);
  // A longer lens spreads the distant lanes. Reduce the apparent bend towards
  // the horizon without changing lane offsets or the physics of collisions.
  return (z, objectX = 0) => {
    const dz = z - currentZ;
    if (dz <= -CAMERA_BACK) return null;
    const depth = CAMERA_BACK / (CAMERA_BACK + dz);
    const w = halfRoad * depth;
    const bend = (roadAt(z).center - origin.center - origin.heading * dz) / (1 + dz / 180);
    const elevation = elevationAt(z).height - ground;
    return { x: width / 2 + w * (bend / ROAD_WIDTH + objectX - playerX),
      y: horizon + depth * (tyreY - horizon) * (1 - elevation / CAMERA_HEIGHT),
      w, scale: w / ROAD_WIDTH };
  };
}
export function convertZPositionRoadTo2dCoords(playerX, z, currentZPosition, width = 320, objectX = 0) {
  return createProjection(playerX, currentZPosition, width)(z, objectX);
}
export function carTurn(s, steering = 0) {
  if (s.speed < 0.5) return 0;
  const bend = roadAt(s.distance).curvature * 45;
  return Math.max(-1, Math.min(1, steering * 0.75 + bend));
}
