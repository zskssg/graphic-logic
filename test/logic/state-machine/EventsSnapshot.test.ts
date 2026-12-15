import { describe, expect, it } from 'vitest';
import { BaseStateMachine } from '../../../src/logic/state-machine/BaseStateMachine';
import { HierarchicalStateMachine } from '../../../src/logic/state-machine/HierarchicalStateMachine';
import { PushdownStateMachine } from '../../../src/logic/state-machine/PushdownStateMachine';
import { AlwaysTrueCondition } from '../../../src/logic/state-machine/conditions';
import {
  HierarchicalStateInterface,
  StateInterface,
} from '../../../src/logic/state-machine/interfaces';

/**
 * 创建测试状态
 * @param name 状态名称
 * @returns 状态对象
 */
function createState(name: string): StateInterface {
  return {
    name,
    enter: () => undefined,
    update: () => undefined,
    exit: () => undefined,
  };
}

/**
 * 创建分层测试状态
 * @param name 状态名称
 * @param parent 父状态
 * @param defaultChild 默认子状态
 * @returns 分层状态对象
 */
function createHierarchicalState(
  name: string,
  parent?: string,
  defaultChild?: string,
): HierarchicalStateInterface {
  const state: HierarchicalStateInterface = {
    name,
    children: [],
    enter: () => undefined,
    update: () => undefined,
    exit: () => undefined,
  };

  if (parent !== undefined) {
    state.parent = parent;
  }
  if (defaultChild !== undefined) {
    state.defaultChild = defaultChild;
  }

  return state;
}

describe('StateMachine 事件与快照', () => {
  it('应按顺序触发状态与转换事件', () => {
    const machine = new BaseStateMachine({});
    machine.addState(createState('Idle'));
    machine.addState(createState('Running'));
    machine.addTransition({
      from: 'Idle',
      to: 'Running',
      condition: new AlwaysTrueCondition(),
      label: 'start',
    });

    const events: string[] = [];
    machine.on('state:enter', ({ state }) => {
      events.push(`enter:${state}`);
    });
    machine.on('state:exit', ({ state }) => {
      events.push(`exit:${state}`);
    });
    machine.on('transition', ({ from, to, label }) => {
      events.push(`transition:${from}->${to}:${label}`);
    });

    machine.initialize('Idle');
    machine.update(1);

    expect(events).toEqual([
      'enter:Idle',
      'transition:Idle->Running:start',
      'exit:Idle',
      'enter:Running',
    ]);
  });

  it('应保存并恢复基础状态机快照', () => {
    const machine = new BaseStateMachine({ score: 1 });
    machine.addState(createState('Idle'));
    machine.addState(createState('Running'));
    machine.initialize('Running');

    const snapshot = machine.getSnapshot();
    machine.getContext().score = 2;

    expect(snapshot.currentState).toBe('Running');
    expect(snapshot.context).toEqual({ score: 1 });

    const restored = new BaseStateMachine({});
    restored.addState(createState('Idle'));
    restored.addState(createState('Running'));
    restored.restoreSnapshot(snapshot);

    expect(restored.currentState).toBe('Running');
    expect(restored.getContext()).toEqual({ score: 1 });
  });

  it('应保存并恢复下推状态机的状态栈', () => {
    const machine = new PushdownStateMachine({ step: 1 });
    machine.addState(createState('A'));
    machine.addState(createState('B'));
    machine.initialize('A');
    machine.pushState('B');

    const snapshot = machine.getSnapshot();
    expect(snapshot.stack).toEqual(['A', 'B']);

    const restored = new PushdownStateMachine({});
    restored.addState(createState('A'));
    restored.addState(createState('B'));
    restored.restoreSnapshot(snapshot);

    expect(restored.getStateStack()).toEqual(['A', 'B']);
    expect(restored.currentState).toBe('B');
    expect(restored.getContext()).toEqual({ step: 1 });
  });

  it('应保存并恢复分层状态机的活动路径', () => {
    const machine = new HierarchicalStateMachine({ level: 1 });
    machine.addState(createHierarchicalState('Root', undefined, 'Child'));
    machine.addState(createHierarchicalState('Child', 'Root', 'Leaf'));
    machine.addState(createHierarchicalState('Leaf', 'Child'));
    machine.initialize('Root');

    expect(machine.getActiveStates()).toEqual(['Root', 'Child', 'Leaf']);

    const snapshot = machine.getSnapshot();
    expect(snapshot.activeStates).toEqual(['Root', 'Child', 'Leaf']);

    const restored = new HierarchicalStateMachine({});
    restored.addState(createHierarchicalState('Root', undefined, 'Child'));
    restored.addState(createHierarchicalState('Child', 'Root', 'Leaf'));
    restored.addState(createHierarchicalState('Leaf', 'Child'));
    restored.restoreSnapshot(snapshot);

    expect(restored.currentState).toBe('Leaf');
    expect(restored.getActiveStates()).toEqual(['Root', 'Child', 'Leaf']);
    expect(restored.getContext()).toEqual({ level: 1 });
  });
});
