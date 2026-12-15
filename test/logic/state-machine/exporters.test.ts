import { describe, it, expect } from 'vitest';
import { BaseStateMachine } from '../../../src/logic/state-machine/BaseStateMachine';
import {
  AlwaysFalseCondition,
  AlwaysTrueCondition,
} from '../../../src/logic/state-machine/conditions';
import { StateInterface } from '../../../src/logic/state-machine/interfaces';
import {
  stateMachineToDot,
  stateMachineToMermaid,
} from '../../../src/logic/state-machine/exporters';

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

describe('stateMachineExporter', () => {
  it('应导出 Mermaid 状态图', () => {
    const machine = new BaseStateMachine({});
    machine.addState(createState('Idle'));
    machine.addState(createState('Running'));
    machine.addTransition({
      from: 'Idle',
      to: 'Running',
      condition: new AlwaysTrueCondition(),
      label: 'start',
    });
    machine.addTransition({
      from: 'Running',
      to: 'Idle',
      condition: new AlwaysFalseCondition(),
      label: 'stop',
    });

    const mermaid = stateMachineToMermaid(machine);

    expect(mermaid).toContain('stateDiagram-v2');
    expect(mermaid).toContain('state "Idle" as s0');
    expect(mermaid).toContain('state "Running" as s1');
    expect(mermaid).toContain('s0 --> s1: start');
    expect(mermaid).toContain('s1 --> s0: stop');
  });

  it('应导出 DOT 状态图', () => {
    const machine = new BaseStateMachine({});
    machine.addState(createState('Idle'));
    machine.addState(createState('Running'));
    machine.addTransition({
      from: 'Idle',
      to: 'Running',
      condition: new AlwaysTrueCondition(),
      label: 'start',
    });

    const dot = stateMachineToDot(machine);

    expect(dot).toContain('digraph StateMachine {');
    expect(dot).toContain('"Idle";');
    expect(dot).toContain('"Running";');
    expect(dot).toContain('"Idle" -> "Running" [label="start"];');
    expect(dot.trim().endsWith('}')).toBe(true);
  });

  it('应转义状态名与标签中的特殊字符', () => {
    const machine = new BaseStateMachine({});
    machine.addState(createState('He said "hi"\nnext'));
    machine.addState(createState('Done'));
    machine.addTransition({
      from: 'He said "hi"\nnext',
      to: 'Done',
      condition: new AlwaysTrueCondition(),
      label: 'go "now"',
    });

    const mermaid = stateMachineToMermaid(machine);
    const dot = stateMachineToDot(machine);

    expect(mermaid).toContain(`state "He said 'hi' next" as s0`);
    expect(mermaid).toContain(`s0 --> s1: go 'now'`);
    expect(dot).toContain('"He said \\"hi\\"\\nnext";');
    expect(dot).toContain('[label="go \\"now\\""]');
  });

  it('空状态机应只输出图头', () => {
    const machine = new BaseStateMachine({});

    expect(stateMachineToMermaid(machine)).toBe('stateDiagram-v2');
    expect(stateMachineToDot(machine)).toContain('digraph StateMachine {');
  });

  it('getAllTransitions 应返回全部转换副本', () => {
    const machine = new BaseStateMachine({});
    machine.addState(createState('A'));
    machine.addState(createState('B'));
    machine.addTransition({
      from: 'A',
      to: 'B',
      condition: new AlwaysTrueCondition(),
    });

    const transitions = machine.getAllTransitions();
    transitions[0]!.label = 'changed';

    expect(transitions).toHaveLength(1);
    expect(machine.getAllTransitions()[0]?.label).toBeUndefined();
  });
});
