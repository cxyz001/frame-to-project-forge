export const BELT_TOP = 1.16;
export const BOX_SIZE = .62;
/** One long sorting belt running parallel to the dock wall, in front of the storage hall. */
export const BELT = { z: 1.5, start: -17, end: 6.5 } as const;
export const BELT_HALF_WIDTH = .63;
/** Scan tunnels the parcels pass through. */
export const TUNNELS = [-12, 0] as const;
/** Dock door centres along the dock wall; trucks use the last two. */
export const DOCKS = [4, 8.5, 13] as const;
export function parcelPosition(progress: number) {
  return { x: BELT.start + BOX_SIZE / 2 + (BELT.end - BELT.start - BOX_SIZE) * progress, y: BELT_TOP + BOX_SIZE / 2, z: BELT.z };
}
/** The AGV shuttles along its guide lane in front of the belt and turns round at each end. */
export const AGV_LANE = { z: 5.2, start: -12, end: 2 } as const;
export function robotPosition(time: number) {
  const phase = (time % 28) / 28;
  const t = phase < .5 ? phase * 2 : (1 - phase) * 2;
  const e = t * t * (3 - 2 * t);
  return { x: AGV_LANE.start + (AGV_LANE.end - AGV_LANE.start) * e, y: 0, z: AGV_LANE.z, heading: phase < .5 ? Math.PI / 2 : -Math.PI / 2 };
}

/** Real truck manoeuvre (as in the reference video): pull straight out of the dock,
 * steer through a quarter turn onto the yard road, leave, then reverse back along the
 * same path into the dock. Trucks take turns: each owns half of a 40 s cycle. */
export const TRUCK_CYCLE = 40;
const DOCK_Z = -3, STRAIGHT = 6, RADIUS = 5, EXIT = 16;
const ARC = RADIUS * Math.PI / 2, PATH = STRAIGHT + ARC + EXIT;
const ease = (t: number) => t * t * (3 - 2 * t);
function along(x0: number, s: number) {
  if (s <= STRAIGHT) return { x: x0, z: DOCK_Z + s, heading: 0, curve: 0 };
  if (s <= STRAIGHT + ARC) {
    const a = (s - STRAIGHT) / RADIUS;
    return { x: x0 + RADIUS - RADIUS * Math.cos(a), z: DOCK_Z + STRAIGHT + RADIUS * Math.sin(a), heading: a, curve: 1 };
  }
  return { x: x0 + RADIUS + (s - STRAIGHT - ARC), z: DOCK_Z + STRAIGHT + RADIUS, heading: Math.PI / 2, curve: 0 };
}
export function truckPose(x0: number, time: number, slot: number) {
  const p = (((time - slot * TRUCK_CYCLE / 2) % TRUCK_CYCLE) + TRUCK_CYCLE) % TRUCK_CYCLE / (TRUCK_CYCLE / 2);
  let s = 0;
  if (p >= 1) s = 0;
  else if (p < .06) s = 0;
  else if (p < .42) s = PATH * ease((p - .06) / .36) ** 1.4;
  else if (p < .52) s = PATH;
  else if (p < .94) s = PATH * (1 - ease((p - .52) / .42));
  return { ...along(x0, s), s };
}
