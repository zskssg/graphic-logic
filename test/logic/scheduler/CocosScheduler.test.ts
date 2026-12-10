import { describe, it, expect, vi } from 'vitest';
import { CocosScheduler } from '../../../src/logic/scheduler/CocosScheduler';
import { SchedulerManager } from '../../../src/logic/scheduler/SchedulerManager';

describe('CocosScheduler', () => {
  it('should unschedule the scheduled callback when paused', () => {
    const component = {
      scheduleOnce: vi.fn(),
      unschedule: vi.fn(),
    };
    const scheduler = new CocosScheduler(component);

    scheduler.start();

    const scheduledCallback = component.scheduleOnce.mock.calls[0]![0] as () => void;
    expect(typeof scheduledCallback).toBe('function');

    scheduler.pause();

    expect(component.unschedule).toHaveBeenCalledWith(scheduledCallback);
  });

  it('should reject reusing a non-cocos scheduler name', () => {
    SchedulerManager.clear();
    SchedulerManager.getScheduler('shared-name');

    expect(() => SchedulerManager.getCocosScheduler({}, 'shared-name')).toThrow(
      /not a CocosScheduler/,
    );

    SchedulerManager.clear();
  });
});
