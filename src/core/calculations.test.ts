import { describe, expect, it } from 'vitest';
import {
  calculateDeadline,
  calculateDiskUsage,
  calculateElectricity,
  calculateFarmComparison,
  calculateQueueSummary,
  calculateRender,
  createDefaultState,
  formatDuration,
  formatDurationCompact,
  resolveFrameCount,
  toSeconds,
} from './calculations';
import type { QueueItem } from './types';

describe('Render Calculator Core Math', () => {
  it('converts time units to seconds accurately', () => {
    expect(toSeconds(45, 'sec')).toBe(45);
    expect(toSeconds(2.5, 'min')).toBe(150);
    expect(toSeconds(1.5, 'hr')).toBe(5400);
    expect(toSeconds(-5, 'min')).toBe(0);
  });

  it('resolves frames across count, range, and duration*fps modes', () => {
    const base = createDefaultState(1_700_000_000_000);

    expect(resolveFrameCount({ ...base.calculator, frameMode: 'count', frameCount: 300 })).toBe(300);
    expect(
      resolveFrameCount({
        ...base.calculator,
        frameMode: 'range',
        frameStart: 1001,
        frameEnd: 1240,
      }),
    ).toBe(240);
    expect(
      resolveFrameCount({
        ...base.calculator,
        frameMode: 'duration',
        durationSec: 12,
        fps: 24,
      }),
    ).toBe(288);
  });

  it('calculates total render time with overhead, machines, and what-if scaling', () => {
    const now = 1_700_000_000_000;
    const state = createDefaultState(now);
    state.calculator = {
      ...state.calculator,
      timePerFrame: 60,
      timeUnit: 'sec',
      frameMode: 'count',
      frameCount: 120,
      machines: 2,
      overheadPercent: 0,
      startMode: 'now',
      whatIfEnabled: false,
    };

    const res = calculateRender(state.calculator, now);
    expect(res.effectiveFrames).toBe(120);
    expect(res.totalSeconds).toBe(3600); // 120 * 60 / 2
    expect(res.finishTimestamp).toBe(now + 3600 * 1000);

    // Enable 1080p -> 4K UHD (4x pixels) and 0.5x samples => net 2x
    const whatIf = calculateRender(
      {
        ...state.calculator,
        whatIfEnabled: true,
        baseResolution: '1080p',
        targetResolution: '4k_uhd',
        sampleMultiplier: 0.5,
      },
      now,
    );
    expect(whatIf.totalSeconds).toBe(7200);
    expect(whatIf.deltaSeconds).toBe(3600);
  });

  it('computes reverse deadline targets (max sec/frame & required machines)', () => {
    const start = 1_700_000_000_000;
    const target = start + 2 * 3600 * 1000; // 2 hours available (7200s)
    // Current job: 240 frames * 60s on 1 machine = 14400s (4h) -> exceeds by 2h
    const dl = calculateDeadline(14400, 240, 60, 1, start, target);
    expect(dl.onTrack).toBe(false);
    expect(dl.marginSeconds).toBe(-7200);
    expect(dl.maxSecondsPerFrame).toBe(30); // 7200 / 240
    expect(dl.requiredMachines).toBe(2); // 14400 / 7200
    expect(dl.optimizationNeededPercent).toBeCloseTo(50, 1);
  });

  it('computes electricity kWh, cost, and render farm comparison', () => {
    const elec = calculateElectricity(10 * 3600, 2, 500, 0.2); // 10h * 2 * 500W = 10 kWh -> $2.00
    expect(elec.totalKwh).toBeCloseTo(10, 4);
    expect(elec.totalCost).toBeCloseTo(2, 4);

    const base = createDefaultState();
    const farm = calculateFarmComparison(20 * 3600, 10 * 3600, 2, {
      ...base.cost,
      farmNodes: 10,
      farmNodeSpeedMultiplier: 2,
      farmRatePerNodeHour: 1.0,
      farmOverheadPercent: 0,
    });
    // 20h single-machine / (10 * 2) = 1h cloud time, cost = 1h * 10 * $1 = $10
    expect(farm.cloudHours).toBeCloseTo(1, 4);
    expect(farm.cloudCost).toBeCloseTo(10, 4);
    expect(farm.timeSavedSeconds).toBeCloseTo(9 * 3600, 1);
  });

  it('estimates disk usage for EXR and PNG sequences', () => {
    const exr = calculateDiskUsage(240, '1080p', 'exr16_dwaa', 24, 1, 50);
    expect(exr.mbPerFrame).toBeGreaterThan(3);
    expect(exr.mbPerFrame).toBeLessThan(6);
    expect(exr.totalGb).toBeGreaterThan(0.7);

    const heavyMulti = calculateDiskUsage(1000, '4k_uhd', 'exr32_multi', 24, 4, 50);
    expect(heavyMulti.exceedsFreeSpace).toBe(true);
  });

  it('chains active queue items chronologically and skips disabled items', () => {
    const start = 1_700_000_000_000;
    const items: QueueItem[] = [
      {
        id: '1',
        name: 'Shot A',
        enabled: true,
        frames: 100,
        timePerFrameSec: 10,
        machines: 1,
        overheadPercent: 0,
        resolution: '1080p',
        format: 'png8',
        aovPasses: 1,
        totalSeconds: 1000,
        diskGb: 0.3,
        electricityCost: 0.1,
        createdAt: start,
      },
      {
        id: '2',
        name: 'Shot B (paused)',
        enabled: false,
        frames: 50,
        timePerFrameSec: 10,
        machines: 1,
        overheadPercent: 0,
        resolution: '1080p',
        format: 'png8',
        aovPasses: 1,
        totalSeconds: 500,
        diskGb: 0.2,
        electricityCost: 0.05,
        createdAt: start,
      },
      {
        id: '3',
        name: 'Shot C',
        enabled: true,
        frames: 200,
        timePerFrameSec: 10,
        machines: 1,
        overheadPercent: 0,
        resolution: '1080p',
        format: 'png8',
        aovPasses: 1,
        totalSeconds: 2000,
        diskGb: 0.6,
        electricityCost: 0.2,
        createdAt: start,
      },
    ];

    const summary = calculateQueueSummary(items, start);
    expect(summary.activeCount).toBe(2);
    expect(summary.totalFrames).toBe(300);
    expect(summary.totalSeconds).toBe(3000);
    expect(summary.finalFinishTimestamp).toBe(start + 3000 * 1000);
    expect(summary.chainedItems[2].chainedStartTimestamp).toBe(start + 1000 * 1000);
  });

  it('formats durations cleanly', () => {
    expect(formatDuration(3665)).toBe('1h 1m 5s');
    expect(formatDurationCompact(45)).toBe('<1m');
    expect(formatDurationCompact(2700)).toBe('45m');
    expect(formatDurationCompact(7200)).toBe('2h');
  });
});
