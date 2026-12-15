import { describe, it, expect } from 'vitest';
import { BehaviorTree } from '../../../src/logic/behavior-tree/BehaviorTree';
import { SequenceNode } from '../../../src/logic/behavior-tree/composite-nodes';
import { InverterNode } from '../../../src/logic/behavior-tree/decorator-nodes';
import { ActionNode } from '../../../src/logic/behavior-tree/leaf-nodes';
import { BehaviorNodeStatus } from '../../../src/logic/behavior-tree/interfaces';
import {
  behaviorTreeToDot,
  behaviorTreeToMermaid,
} from '../../../src/logic/behavior-tree/exporters';

describe('behaviorTreeExporter', () => {
  it('应导出组合节点与装饰节点的 Mermaid 图', () => {
    const root = new SequenceNode('root', 'Root');
    const action = new ActionNode('action', () => BehaviorNodeStatus.SUCCESS, 'Action');
    const inverter = new InverterNode('inverter', 'Inverter');
    const child = new ActionNode('child', () => BehaviorNodeStatus.SUCCESS, 'Child');
    inverter.setChild(child);
    root.addChild(action);
    root.addChild(inverter);

    const tree = new BehaviorTree('tree', 'Tree', root);
    const mermaid = behaviorTreeToMermaid(tree);

    expect(mermaid).toContain('flowchart TD');
    expect(mermaid).toContain('n0[["Root<br/>(composite)"]]');
    expect(mermaid).toContain('n1(["Action<br/>(leaf)"])');
    expect(mermaid).toContain('n2{{"Inverter<br/>(decorator)"}}');
    expect(mermaid).toContain('n3(["Child<br/>(leaf)"])');
    expect(mermaid).toContain('n0 --> n1');
    expect(mermaid).toContain('n0 --> n2');
    expect(mermaid).toContain('n2 --> n3');
  });

  it('应导出组合节点与装饰节点的 DOT 图', () => {
    const root = new SequenceNode('root', 'Root');
    const action = new ActionNode('action', () => BehaviorNodeStatus.SUCCESS, 'Action');
    const inverter = new InverterNode('inverter', 'Inverter');
    const child = new ActionNode('child', () => BehaviorNodeStatus.SUCCESS, 'Child');
    inverter.setChild(child);
    root.addChild(action);
    root.addChild(inverter);

    const tree = new BehaviorTree('tree', 'Tree', root);
    const dot = behaviorTreeToDot(tree);

    expect(dot).toContain('digraph BehaviorTree {');
    expect(dot).toContain('"n0" [label="Root\\n(composite)", shape=box];');
    expect(dot).toContain('"n1" [label="Action\\n(leaf)", shape=ellipse];');
    expect(dot).toContain('"n2" [label="Inverter\\n(decorator)", shape=hexagon];');
    expect(dot).toContain('"n0" -> "n1";');
    expect(dot).toContain('"n2" -> "n3";');
  });

  it('单节点树应只输出一个节点', () => {
    const root = new ActionNode('action', () => BehaviorNodeStatus.SUCCESS, 'Action');
    const tree = new BehaviorTree('tree', 'Tree', root);

    const mermaid = behaviorTreeToMermaid(tree);

    expect(mermaid).toContain('n0(["Action<br/>(leaf)"])');
    expect(mermaid).not.toContain('-->');
  });

  it('应转义节点名称中的特殊字符', () => {
    const root = new ActionNode('action', () => BehaviorNodeStatus.SUCCESS, 'Action "A"\nB');
    const tree = new BehaviorTree('tree', 'Tree', root);

    const mermaid = behaviorTreeToMermaid(tree);
    const dot = behaviorTreeToDot(tree);

    expect(mermaid).toContain(`n0(["Action 'A' B<br/>(leaf)"])`);
    expect(dot).toContain('"n0" [label="Action \\"A\\"\\nB\\n(leaf)", shape=ellipse];');
  });
});
