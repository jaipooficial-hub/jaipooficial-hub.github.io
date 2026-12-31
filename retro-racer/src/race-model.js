import { LANE_CENTERS, LAP_LENGTH, MAX_SPEED, NITRO_MAX_SPEED, TRAFFIC_COLORS } from './config.js?v=trafico1';
import { elevationAt, carTurn } from './road.js?v=trafico1';
export { MAX_SPEED };
export const MAX_AMMO = 40;
export const AMMO_PER_CRATE = 5;
export const TANK_RANGE = 2000;
export const FUEL_PER_CAN = 25;
export const MAX_LIVES = 3;
export const NITRO_PER_HIT = 15;
const BOOST_SECONDS = 3;

// Paint indices follow TRAFFIC_COLORS. Introduce chasers after the opening stretch.
const RED = 0, GREEN = 3;
const PAINT_ORDER = [1, 2, GREEN, 6, RED, 5, 7, 4];
const CRUISE_SPEED = [27, 17, 36, 26, 31, 20, 24, 38];
export function trafficSpacing(distance) {
  return Math.max(30, 112 / (1 + distance / 1800));
}
function fillTraffic(s, random) {
  let z = Math.max(s.distance, ...s.traffic.map(car => car.z));
  while (z < s.distance + 520) {
    const i = s.nextCar++;
    const color = PAINT_ORDER[i % TRAFFIC_COLORS.length];
    const lane = i < 4 ? [3, 0, 2, 4][i] : (i * 3 + Math.floor(random() * LANE_CENTERS.length)) % LANE_CENTERS.length;
    z += trafficSpacing(s.distance) * (.9 + random() * .2);
    s.traffic.push({z, x:LANE_CENTERS[lane], lane, color, speed:CRUISE_SPEED[color]+random()*4,
      changeIn:0, destroyed:false, passed:false});
  }
}
function moveTraffic(s, dt, random) {
  for (const car of s.traffic) {
    car.previousZ = car.z;
    car.previousX = car.x;
    const gap = car.z - s.distance;
    if (car.destroyed || gap > 205 || gap < 24) continue;
    let aim = car.x;
    if (car.color === RED) {
      // Commit to the approach for the final metres so a late dodge works.
      aim = Math.max(-.8, Math.min(.8, s.x));
    } else if (car.color === GREEN) {
      car.changeIn -= dt;
      if (car.changeIn <= 0) {
        const last = LANE_CENTERS.length - 1;
        car.lane += car.lane === 0 ? 1 : car.lane === last ? -1 : random() < .5 ? -1 : 1;
        car.changeIn = .54 + .45 * random();
      }
      aim = LANE_CENTERS[car.lane];
    } else continue;
    const step = (car.color === RED ? .69 : 1.05) * dt;
    const x = car.x + Math.max(-step, Math.min(step, aim - car.x));
    if (!s.traffic.some(other => other !== car && !other.destroyed &&
        Math.abs(other.z-car.z)<12 && Math.abs(other.x-x)<.35)) car.x = x;
  }
  // Queue behind a slower car in the same lane, without reducing cruise speed permanently.
  const ordered = [...s.traffic].sort((a,b) => b.z-a.z);
  for (let i=0; i<ordered.length; i++) {
    const car = ordered[i];
    car.z += car.speed * dt;
    for (let j=i-1; j>=0 && !car.destroyed; j--) {
      const ahead = ordered[j];
      if (ahead.previousZ-car.previousZ > 14) break;
      if (!ahead.destroyed && Math.abs(ahead.x-car.x)<.35) {
        car.z = Math.min(car.z, Math.max(car.previousZ, ahead.z-10));
      }
    }
  }
}

// Alternate missiles and petrol. Only the next few pickups need to exist.
function populatePickups(s) {
  while (90 + s.nextPickup * 160 <= s.distance + 480) {
    const i = s.nextPickup++;
    s.pickups.push({z: 90 + i * 160, x: LANE_CENTERS[(i * 2 + 1) % LANE_CENTERS.length],
      kind: i % 2 ? 'fuel' : 'ammo'});
  }
}

export function createRace(random = Math.random) {
  const s = { phase: 'ready', resumePhase: 'racing', countdown: 1, speed: 0, peakSpeed: 0, x: 0,
    distance: 0, elapsed: 0, sector: 0, overtakes: 0, hits: 0, endReason: '',
    fuel: 100, lives: MAX_LIVES, nitroOn: false, boosting: false, nitroCharge: 100, ammo: 20,
    hitCooldown: 0, flash: 0, message: '', messageTime: 0, messageKind: '',
    shotCooldown: 0, missiles: [], effects: [], pickups: [], nextPickup: 0, visualTurn: 0,
    y: 0, verticalSpeed: 0, airHeight: 0, airborne: false, landingTime: 0, jumps: 0,
    traffic: [], nextCar:0 };
  fillTraffic(s,random);
  populatePickups(s);
  return s;
}
export function startRace(s) { if (s.phase === 'ready') s.phase = 'countdown'; }
export function toggleNitro(s) {
  if (!['racing', 'countdown'].includes(s.phase) || s.nitroCharge <= 0) return;
  s.nitroOn = !s.nitroOn;
  if (!s.nitroOn) s.boosting = false;
}
export function pauseRace(s) {
  if (s.phase === 'paused') s.phase = s.resumePhase;
  else if (['racing', 'countdown'].includes(s.phase)) { s.resumePhase = s.phase; s.phase = 'paused'; s.boosting = false; }
}
function endRun(s, reason) {
  s.phase = 'over';
  s.nitroOn = false;
  s.boosting = false;
  s.endReason = reason;
}
function notify(s, text, kind = '') {
  s.message = text;
  s.messageKind = kind;
  s.messageTime = 1;
}
function collectPickups(s, previousDistance) {
  s.pickups = s.pickups.filter(item => {
    if (item.z < previousDistance - 2) return false;
    if (item.z > s.distance + 2 || Math.abs(item.x - s.x) >= .22) return true;
    if (item.kind === 'ammo') {
      const gain = Math.min(AMMO_PER_CRATE, MAX_AMMO - s.ammo);
      s.ammo += gain;
      notify(s, gain ? 'MISILES +' + gain : 'MISILES AL MAXIMO', 'ammo');
    } else {
      const gain = Math.min(FUEL_PER_CAN, 100 - s.fuel);
      s.fuel += gain;
      notify(s, gain < FUEL_PER_CAN ? 'TANQUE LLENO' : 'GASOLINA +' + gain + '%', 'fuel');
    }
    return false;
  });
  populatePickups(s);
}
export function fireShot(s) {
  if (s.phase !== 'racing' || s.shotCooldown > 0) return false;
  if (s.ammo <= 0) {
    if (s.messageTime <= 0) notify(s, 'SIN MISILES', 'warning');
    return false;
  }
  s.shotCooldown = 0.24;
  s.ammo--;
  s.missiles.push({ z: s.distance + 3, x: s.x, speed: s.speed + 180, life: 1.6,
    height: s.airHeight + .6, dropRate:s.airHeight / 55 });
  return true;
}
export function stepJump(s, previousDistance, dt) {
  const ground = elevationAt(s.distance), before = elevationAt(previousDistance);
  s.landingTime = Math.max(0, s.landingTime - dt);
  if (!s.airborne) {
    // Road-relative downforce becomes negative near the crest. Leave the road
    // with the upward velocity of the ramp instead of popping up vertically.
    const requiredForce = 9.8 + before.curvature * s.speed * s.speed;
    if (s.speed >= 45 && before.grade > .005 && requiredForce < 0 && !s.landingTime) {
      s.airborne = true; s.y = before.height;
      s.verticalSpeed = before.grade * s.speed; s.jumps++;
      if (!s.messageTime) notify(s, 'SALTO');
    } else { s.y = ground.height; s.verticalSpeed = ground.grade * s.speed; }
  }
  if (s.airborne) {
    s.y += s.verticalSpeed * dt - 4.9 * dt * dt;
    s.verticalSpeed -= 9.8 * dt;
    if (s.y <= ground.height && s.verticalSpeed <= ground.grade * s.speed) {
      s.y = ground.height; s.verticalSpeed = ground.grade * s.speed;
      s.airborne = false; s.landingTime = .3;
    }
  }
  s.airHeight = Math.max(0, s.y - ground.height);
}
export function stepRace(s, input, dt, random = Math.random) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, 0.05);
  if (s.phase === 'countdown') {
    s.countdown = Math.max(0, s.countdown - dt);
    if (s.countdown < 1e-8) { s.countdown = 0; s.phase = 'racing'; }
    return;
  }
  if (s.phase !== 'racing') return;
  if (s.lives <= 0) return endRun(s, 'crashes');
  if (s.fuel <= 0) return endRun(s, 'fuel');
  s.elapsed += dt;
  s.hitCooldown = Math.max(0, s.hitCooldown - dt); s.flash = Math.max(0, s.flash - dt);
  s.messageTime = Math.max(0, s.messageTime - dt);
  s.shotCooldown = Math.max(0, s.shotCooldown - dt);
  const boost = s.nitroOn && !input.down && s.nitroCharge > 0;
  const boostTime = boost ? Math.min(dt, s.nitroCharge * BOOST_SECONDS / 100) : 0;
  s.nitroCharge = Math.max(0, s.nitroCharge - boostTime * 100 / BOOST_SECONDS);
  // Disarm before applying hits so a later refill never starts a new boost.
  if (s.nitroCharge < 1e-8) {
    s.nitroCharge = 0;
    s.nitroOn = false;
  }
  s.boosting = boost && s.nitroOn;
  const boostMomentum = !boost && s.speed > MAX_SPEED;
  // Preserve turbo momentum after the charge expires. Throttle cannot add speed
  // above the normal limit. After three seconds it still carries ~400 km/h;
  // the remaining momentum fades naturally instead of hitting a timed cap.
  const accel = input.down ? -95 : boost ? 130
    : boostMomentum ? (input.up ? -4.5 : -7.5) : input.up ? 65 : -12;
  const limit = boost || boostMomentum ? NITRO_MAX_SPEED : MAX_SPEED;
  const floor = boostMomentum && input.up && !input.down ? MAX_SPEED : 0;
  s.speed = Math.max(floor, Math.min(limit, s.speed + accel * (boost ? boostTime : dt)));
  const steering = Number(!!input.right) - Number(!!input.left);
  // Smooth yaw in simulation time, independent of the display refresh rate.
  const targetTurn = carTurn(s, steering);
  s.visualTurn += (targetTurn - s.visualTurn) * (1 - Math.exp(-dt / .12));
  // x is relative to the road, just like traffic and shots. The camera and car
  // follow the track tangent automatically; steering only changes lane offset.
  s.x += steering * Math.min(2.1, s.speed * .023) * dt;
  s.x = Math.max(-1.65, Math.min(1.65, s.x));
  if (Math.abs(s.x) > 0.94 && s.speed > 22) s.speed = Math.max(22, s.speed - 55 * dt);
  s.peakSpeed = Math.max(s.peakSpeed, Math.round(s.speed * 3.6));
  // Launch before travelling this frame, including when directly above a car.
  if (input.fire) fireShot(s);
  const previousDistance = s.distance;
  const travel = Math.min(s.speed * dt, s.fuel * TANK_RANGE / 100);
  s.distance += travel;
  s.fuel = Math.max(0, s.fuel - travel * 100 / TANK_RANGE);
  if (s.fuel < 1e-8) s.fuel = 0;
  stepJump(s, previousDistance, dt);
  moveTraffic(s,dt,random);
  s.effects = s.effects.filter(effect => (effect.life -= dt) > 0);
  for (const missile of s.missiles) {
    const previousZ = missile.z;
    missile.z += missile.speed * dt; missile.life -= dt;
    // Dive to road height within 55 m, sooner if a car is close in the firing lane.
    let descent = 55;
    // Swept relative collision: even at nitro speed a shot cannot skip a car.
    let target = null, firstHit = Infinity;
    for (const car of s.traffic) {
      if (car.destroyed) continue;
      const before = car.previousZ - previousZ, after = car.z - missile.z;
      if (before >= -3 && Math.abs(car.x-missile.x) <= .22) descent = Math.min(descent, Math.max(0,before-3));
      if (before >= -3 && after <= 3) {
        const hit = Math.max(0, (before - 3) / Math.max(0.001, before - after));
        const impactX = car.previousX + (car.x - car.previousX) * hit;
        if (Math.abs(impactX-missile.x) > .22) continue;
        if (hit < firstHit) { firstHit = hit; target = car; }
      }
    }
    const travelZ = missile.z - previousZ;
    missile.height = target || descent <= travelZ ? .6 :
      Math.max(.6, missile.height - Math.max(missile.dropRate, (missile.height-.6)/descent) * travelZ);
    if (target) {
      target.destroyed = true; missile.life = 0; s.hits++;
      const gain = Math.min(NITRO_PER_HIT, 100 - s.nitroCharge);
      s.nitroCharge += gain;
      notify(s, gain < NITRO_PER_HIT ? 'NITRO AL MAXIMO' : 'NITRO +' + gain + '%', 'nitro');
      s.effects.push({ x: target.x, z: target.z, life: 0.45 });
    }
  }
  s.missiles = s.missiles.filter(b => b.life > 0 && b.z > s.distance - 5);
  collectPickups(s, previousDistance);
  for (const car of s.traffic) {
    const gap = car.z - s.distance;
    const crossed = car.previousZ >= previousDistance && car.z <= s.distance;
    if (!car.destroyed && !car.collided && s.airHeight < 1.2 && !s.hitCooldown && (Math.abs(gap) < 4 || crossed) && Math.abs(car.x - s.x) < 0.32) {
      car.collided = true;
      s.lives--;
      s.speed *= 0.42; s.hitCooldown = 1.4; s.flash = 0.4;
      notify(s, 'CHOQUE  -1 VIDA', 'warning');
      if (!s.lives) return endRun(s, 'crashes');
    }
    if (gap < -8 && !car.passed) { car.passed = true; if (!car.destroyed) s.overtakes++; }
  }
  if (s.traffic.length) {
    s.traffic = s.traffic.filter(car => car.z >= s.distance - 60);
    fillTraffic(s,random);
  }
  const sector = Math.floor(s.distance / (LAP_LENGTH / 3));
  if (sector > s.sector && !s.messageTime) notify(s, 'TRAMO ' + (sector + 1));
  s.sector = sector;
  if (!s.fuel) endRun(s, 'fuel');
}
