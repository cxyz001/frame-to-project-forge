import { describe, expect, it } from 'vitest';
import { AGV_LANE, BELT, BELT_HALF_WIDTH, BELT_TOP, BOX_SIZE, DOCKS, parcelPosition, robotPosition } from '../components/logistics-layout';

describe('Logistics world-space constraints', () => {
  it('keeps parcel bottoms on the roller surface for the full cycle', () => {
    for (let i = 0; i <= 1000; i++) {
      const p = parcelPosition(i / 1000);
      expect(p.y - BOX_SIZE / 2).toBeCloseTo(BELT_TOP);
      expect(p.z).toBe(BELT.z);
      expect(p.x - BOX_SIZE / 2).toBeGreaterThanOrEqual(BELT.start);
      expect(p.x + BOX_SIZE / 2).toBeLessThanOrEqual(BELT.end);
    }
  });
  it('keeps the entire AGV footprint clear of the belt and inside its lane', () => {
    for (let t = 0; t <= 56; t += .05) {
      const p = robotPosition(t);
      expect(p.y).toBe(0);
      expect(p.z - .575).toBeGreaterThan(BELT.z + BELT_HALF_WIDTH);
      expect(p.x).toBeGreaterThanOrEqual(AGV_LANE.start);
      expect(p.x).toBeLessThanOrEqual(AGV_LANE.end);
    }
  });
  it('ends the belt before the truck lanes so trucks never cross it', () => {
    expect(BELT.end).toBeLessThan(DOCKS[1] - 1.15);
  });
});
