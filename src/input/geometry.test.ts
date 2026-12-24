import { describe, expect, it } from 'vitest';
import { errorRadiusCm, gazeSnapPx, minTargetCm } from './geometry';

// Figures from docs/reasearch.md, "Optical limits of consumer cameras".
describe('target geometry', () => {
  it('matches the research table at 60 cm', () => {
    expect(errorRadiusCm(0.91, 60)).toBeCloseTo(0.95, 1); // EyeLink
    expect(errorRadiusCm(3.18, 60)).toBeCloseTo(3.33, 1); // ARKit
    expect(errorRadiusCm(4.17, 60)).toBeCloseTo(4.37, 1); // WebGazer
    expect(minTargetCm(4.17, 60)).toBeCloseTo(8.75, 1);
  });

  it('±3.5° at 60 cm needs ~7.3 cm targets', () => {
    expect(minTargetCm(3.5, 60)).toBeCloseTo(7.34, 1);
  });

  it('webcam gaze snaps by its measured accuracy, never by more than expected', () => {
    expect(gazeSnapPx(280, null)).toBe(70);
    expect(gazeSnapPx(280, 60)).toBe(30);
    expect(gazeSnapPx(280, 400)).toBe(70);
    expect(gazeSnapPx(280, 5)).toBe(12);
  });
});
