import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from '../../src/utils/event-emitter';

interface TestEvents {
  message: { text: string };
  count: number;
}

describe('EventEmitter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('应触发订阅的事件', () => {
    const emitter = new EventEmitter<TestEvents>();
    const received: string[] = [];

    emitter.on('message', (payload) => {
      received.push(payload.text);
    });
    emitter.emit('message', { text: 'hello' });

    expect(received).toEqual(['hello']);
  });

  it('应支持多个监听器与取消订阅函数', () => {
    const emitter = new EventEmitter<TestEvents>();
    let total = 0;

    const unsubscribe = emitter.on('count', (value) => {
      total += value;
    });
    emitter.on('count', (value) => {
      total += value * 10;
    });

    emitter.emit('count', 1);
    expect(total).toBe(11);

    unsubscribe();
    emitter.emit('count', 1);
    expect(total).toBe(21);
  });

  it('once 只应触发一次', () => {
    const emitter = new EventEmitter<TestEvents>();
    const received: number[] = [];

    emitter.once('count', (value) => {
      received.push(value);
    });

    emitter.emit('count', 1);
    emitter.emit('count', 2);

    expect(received).toEqual([1]);
  });

  it('off 应移除指定监听器', () => {
    const emitter = new EventEmitter<TestEvents>();
    const received: string[] = [];
    const listener = (payload: { text: string }): void => {
      received.push(payload.text);
    };

    emitter.on('message', listener);
    emitter.emit('message', { text: 'first' });
    emitter.off('message', listener);
    emitter.emit('message', { text: 'second' });

    expect(received).toEqual(['first']);
  });

  it('removeAllListeners 应清除全部或指定事件', () => {
    const emitter = new EventEmitter<TestEvents>();
    let messageCount = 0;
    let countTotal = 0;

    emitter.on('message', () => {
      messageCount += 1;
    });
    emitter.on('count', (value) => {
      countTotal += value;
    });

    emitter.removeAllListeners('message');
    emitter.emit('message', { text: 'ignored' });
    emitter.emit('count', 2);
    expect(messageCount).toBe(0);
    expect(countTotal).toBe(2);

    emitter.removeAllListeners();
    emitter.emit('count', 3);
    expect(countTotal).toBe(2);
  });

  it('单个监听器抛错不应阻止其他监听器', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const emitter = new EventEmitter<TestEvents>();
    let called = false;

    emitter.on('message', () => {
      throw new Error('boom');
    });
    emitter.on('message', () => {
      called = true;
    });

    emitter.emit('message', { text: 'x' });

    expect(called).toBe(true);
    expect(errorSpy).toHaveBeenCalled();
  });
});
