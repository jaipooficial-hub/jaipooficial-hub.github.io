// Adapted from simondiep/retro-racer (07d6a46), using metres and seconds.
export const LANES = 5;
export const RUMBLE_LENGTH = 2;
export const SEGMENT_LENGTH = 5;
export const LAP_LENGTH = 4800;
export const TOTAL_SEGMENTS = LAP_LENGTH / SEGMENT_LENGTH;
export const DRAW_DISTANCE = 76;
export const FPS = 60;
// Physics uses metres/second; the HUD converts back to the exact km/h limits.
export const MAX_SPEED = 320 / 3.6;
export const NITRO_MAX_SPEED = 450 / 3.6;
export const ROAD_WIDTH = 8;
export const CAMERA_BACK = 34;
export const CAMERA_HEIGHT = 12;
export const HORIZON = 92;
export const LANE_CENTERS = Array.from({length: LANES}, (_, i) => (2 * i + 1 - LANES) / LANES);
// Bright body paints are reserved for traffic; only the player's car is black.
export const TRAFFIC_COLORS = [
  [245, 48, 60], [255, 210, 45], [45, 155, 255], [65, 220, 105],
  [190, 90, 245], [255, 135, 45], [225, 235, 245], [45, 220, 225]
];
