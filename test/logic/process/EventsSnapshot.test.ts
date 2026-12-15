import { describe, expect, it } from 'vitest';
import { ProcessDefinition } from '../../../src/logic/process/ProcessDefinition';
import { ProcessInstance } from '../../../src/logic/process/ProcessInstance';
import { EndNode, StartNode, TaskNode } from '../../../src/logic/process/nodes';
import { ProcessInstanceSnapshot } from '../../../src/logic/process/interfaces';

/**
 * 创建 start -> task -> end 的简单流程
 * @returns 流程定义
 */
function createSimpleProcess(): ProcessDefinition {
  const process = new ProcessDefinition('simple', 'Simple', 'start');

  process.addNode(new StartNode('start', 'Start', 'task'));
  process.addNode(
    new TaskNode(
      'task',
      'Task',
      (context) => {
        context.count = (context.count ?? 0) + 1;
        return null;
      },
      'end',
    ),
  );
  process.addNode(new EndNode('end', 'End'));

  return process;
}

describe('ProcessInstance 事件与快照', () => {
  it('应按顺序触发状态与节点事件', async () => {
    const instance = new ProcessInstance('instance', createSimpleProcess(), {});
    const events: string[] = [];

    instance.on('status:change', ({ status }) => {
      events.push(`status:${status}`);
    });
    instance.on('node:enter', ({ nodeId }) => {
      events.push(`enter:${nodeId}`);
    });
    instance.on('node:exit', ({ nodeId }) => {
      events.push(`exit:${nodeId}`);
    });
    instance.on('complete', () => {
      events.push('complete');
    });

    await instance.execute();

    expect(events).toEqual([
      'status:running',
      'enter:start',
      'exit:start',
      'enter:task',
      'exit:task',
      'enter:end',
      'exit:end',
      'status:completed',
      'complete',
    ]);
  });

  it('节点抛错时应触发 node:error 并标记失败', async () => {
    const process = new ProcessDefinition('error', 'Error', 'start');
    process.addNode(new StartNode('start', 'Start', 'task'));
    process.addNode(
      new TaskNode(
        'task',
        'Task',
        () => {
          throw new Error('boom');
        },
        'end',
      ),
    );
    process.addNode(new EndNode('end', 'End'));

    const instance = new ProcessInstance('instance', process, {});
    const errors: unknown[] = [];

    instance.on('node:error', ({ error }) => {
      errors.push(error);
    });

    await expect(instance.execute()).rejects.toThrow('boom');

    expect(errors).toEqual(['boom']);
    expect(instance.status).toBe('failed');
  });

  it('取消时应触发 cancel 事件', () => {
    const instance = new ProcessInstance('instance', createSimpleProcess(), {});
    const events: string[] = [];

    instance.on('cancel', () => {
      events.push('cancel');
    });

    instance.cancel();
    instance.cancel();

    expect(instance.status).toBe('cancelled');
    expect(events).toEqual(['cancel']);
  });

  it('应保存并恢复运行时快照', async () => {
    const instance = new ProcessInstance('instance', createSimpleProcess(), {});
    await instance.execute();

    const snapshot = instance.getSnapshot();

    expect(snapshot.status).toBe('completed');
    expect(snapshot.currentNodeId).toBeNull();
    expect(snapshot.context).toEqual({ count: 1 });
    expect(snapshot.history).toHaveLength(6);

    instance.context.count = 99;
    expect(snapshot.context).toEqual({ count: 1 });

    const restored = new ProcessInstance('restored', createSimpleProcess(), {});
    restored.restoreSnapshot(snapshot);

    expect(restored.status).toBe('completed');
    expect(restored.currentNodeId).toBeNull();
    expect(restored.context).toEqual({ count: 1 });
    expect(restored.getHistory()).toHaveLength(6);
    expect(await restored.resume()).toEqual({ count: 1 });
  });

  it('应支持从节点边界继续执行', async () => {
    const process = new ProcessDefinition('resume', 'Resume', 'start');
    process.addNode(new StartNode('start', 'Start', 'task1'));
    process.addNode(
      new TaskNode(
        'task1',
        'Task 1',
        (context) => {
          context.task1 = true;
          return null;
        },
        'task2',
      ),
    );
    process.addNode(
      new TaskNode(
        'task2',
        'Task 2',
        (context) => {
          context.task2 = true;
          return null;
        },
        'end',
      ),
    );
    process.addNode(new EndNode('end', 'End'));

    const instance = new ProcessInstance('instance', process, {});
    const snapshots: ProcessInstanceSnapshot[] = [];

    instance.on('node:enter', ({ nodeId }) => {
      if (nodeId === 'task2') {
        snapshots.push(instance.getSnapshot());
      }
    });

    await instance.execute();

    const snapshot = snapshots[0];
    if (!snapshot) {
      throw new Error('snapshot was not captured');
    }

    expect(snapshot.currentNodeId).toBe('task2');
    expect(snapshot.context).toEqual({ task1: true });

    const resumed = new ProcessInstance('resumed', process, {});
    resumed.restoreSnapshot(snapshot);

    expect(await resumed.resume()).toEqual({ task1: true, task2: true });
    expect(resumed.status).toBe('completed');
  });

  it('取消后的快照不应允许恢复执行', async () => {
    const instance = new ProcessInstance('instance', createSimpleProcess(), {});
    instance.cancel();

    const snapshot = instance.getSnapshot();
    const restored = new ProcessInstance('restored', createSimpleProcess(), {});
    restored.restoreSnapshot(snapshot);

    await expect(restored.resume()).rejects.toThrow(/cancelled/);
  });
});
