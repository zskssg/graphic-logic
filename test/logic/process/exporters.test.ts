import { describe, it, expect } from 'vitest';
import { ProcessDefinition } from '../../../src/logic/process/ProcessDefinition';
import {
  DecisionNode,
  EndNode,
  ParallelNode,
  StartNode,
  TaskNode,
} from '../../../src/logic/process/nodes';
import { ContinueNode, LoopNode } from '../../../src/logic/process/loop-nodes';
import { processToDot, processToMermaid } from '../../../src/logic/process/exporters';

describe('processExporter', () => {
  it('应导出包含决策节点的 Mermaid 流程图', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'task'));
    process.addNode(new TaskNode('task', 'Task', () => null, 'decision'));
    process.addNode(new DecisionNode('decision', 'Decision', () => 'end'));
    process.addNode(new EndNode('end', 'End'));

    const mermaid = processToMermaid(process);

    expect(mermaid).toContain('flowchart TD');
    expect(mermaid).toContain('n0(["Start"])');
    expect(mermaid).toContain('n1["Task"]');
    expect(mermaid).toContain('n2{"Decision<br/>(动态分支)"}');
    expect(mermaid).toContain('n3(["End"])');
    expect(mermaid).toContain('n0 --> n1');
    expect(mermaid).toContain('n1 --> n2');
    expect(mermaid).not.toContain('n2 -->');
  });

  it('应导出包含决策节点的 DOT 图', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'task'));
    process.addNode(new TaskNode('task', 'Task', () => null, 'decision'));
    process.addNode(new DecisionNode('decision', 'Decision', () => 'end'));
    process.addNode(new EndNode('end', 'End'));

    const dot = processToDot(process);

    expect(dot).toContain('digraph Process {');
    expect(dot).toContain('"start" [label="Start", shape=oval];');
    expect(dot).toContain('"task" [label="Task", shape=box];');
    expect(dot).toContain('"decision" [label="Decision\\n(动态分支)", shape=diamond];');
    expect(dot).toContain('"start" -> "task";');
    expect(dot).toContain('"task" -> "decision";');
  });

  it('应导出并行分支与合并边', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'parallel'));
    process.addNode(new ParallelNode('parallel', 'Parallel', ['b1', 'b2'], 'merge'));
    process.addNode(new TaskNode('b1', 'B1', () => null, 'merge'));
    process.addNode(new TaskNode('b2', 'B2', () => null, 'merge'));
    process.addNode(new TaskNode('merge', 'Merge', () => null, 'end'));
    process.addNode(new EndNode('end', 'End'));

    const mermaid = processToMermaid(process);

    expect(mermaid).toContain('n1[["Parallel"]]');
    expect(mermaid).toContain('n1 --> n2');
    expect(mermaid).toContain('n1 --> n3');
    expect(mermaid).toContain('n2 --> n4');
    expect(mermaid).toContain('n3 --> n4');
  });

  it('应导出循环节点的回边', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'loop'));
    process.addNode(new LoopNode('loop', 'Loop', () => true, 'body', 'exit'));
    process.addNode(new TaskNode('body', 'Body', () => null, 'continue'));
    process.addNode(new ContinueNode('continue', 'Continue', 'loop'));
    process.addNode(new EndNode('exit', 'Exit'));

    const mermaid = processToMermaid(process);

    expect(mermaid).toContain('n1 --> n2');
    expect(mermaid).toContain('n1 --> n4');
    expect(mermaid).toContain('n2 --> n3');
    expect(mermaid).toContain('n3 --> n1');
  });

  it('应声明并连接缺失的后继节点', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'task'));
    process.addNode(new TaskNode('task', 'Task', () => null, 'missing'));

    const mermaid = processToMermaid(process);
    const dot = processToDot(process);

    expect(mermaid).toContain('missing_0["missing"]');
    expect(mermaid).toContain('n1 --> missing_0');
    expect(dot).toContain('"missing" [label="missing", shape=note];');
    expect(dot).toContain('"task" -> "missing";');
  });

  it('应转义节点名称中的特殊字符', () => {
    const process = new ProcessDefinition('p', 'P', 'start');
    process.addNode(new StartNode('start', 'Start', 'task'));
    process.addNode(new TaskNode('task', 'Task "A"\nB', () => null, 'end'));
    process.addNode(new EndNode('end', 'End'));

    const mermaid = processToMermaid(process);
    const dot = processToDot(process);

    expect(mermaid).toContain(`n1["Task 'A' B"]`);
    expect(dot).toContain('"task" [label="Task \\"A\\"\\nB", shape=box];');
  });
});
