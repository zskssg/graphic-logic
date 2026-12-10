import {
  ActionNode,
  BehaviorNodeStatus,
  BehaviorParallelNode,
  Circle,
  DecisionNode,
  EndNode,
  ForEachContinueNode,
  ForEachNode,
  LogicGate,
  NodePool,
  ParallelNode,
  Point,
  ProcessDefinition,
  ProcessEngine,
  StartNode,
  TaskNode,
} from '../dist/index.mjs';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[smoke-dist] ${message}`);
  }
}

// ForEach 必须在构建产物中正常终止并遍历全部元素
{
  const engine = new ProcessEngine();
  const process = new ProcessDefinition('smoke-foreach', 'Smoke ForEach', 'start');

  process.addNode(new StartNode('start', 'Start', 'foreach'));
  process.addNode(new ForEachNode('foreach', 'ForEach', 'items', 'item', 'body', 'end'));
  process.addNode(
    new TaskNode(
      'body',
      'Body',
      (context) => {
        context.processed = [...(context.processed || []), context.item];
        if (context.processed.length > 10) {
          throw new Error('ForEach loop guard triggered');
        }
        return null;
      },
      'continue',
    ),
  );
  process.addNode(new ForEachContinueNode('continue', 'Continue', 'foreach'));
  process.addNode(new EndNode('end', 'End'));

  engine.registerProcess(process);
  const result = await engine.executeProcess('smoke-foreach', { items: ['a', 'b', 'c'] });

  assert(
    JSON.stringify(result.processed) === JSON.stringify(['a', 'b', 'c']),
    `ForEach should process each item exactly once, got ${JSON.stringify(result.processed)}`,
  );
}

// 并行分支的 merge 及后续节点只能执行一次
{
  const engine = new ProcessEngine();
  const process = new ProcessDefinition('smoke-parallel', 'Smoke Parallel', 'start');
  let mergeCount = 0;
  let afterMergeCount = 0;

  process.addNode(new StartNode('start', 'Start', 'parallel'));
  process.addNode(new ParallelNode('parallel', 'Parallel', ['branch1', 'branch2'], 'merge'));
  process.addNode(new TaskNode('branch1', 'Branch 1', () => null, 'merge'));
  process.addNode(new TaskNode('branch2', 'Branch 2', () => null, 'merge'));
  process.addNode(
    new TaskNode(
      'merge',
      'Merge',
      () => {
        mergeCount++;
        return null;
      },
      'afterMerge',
    ),
  );
  process.addNode(
    new TaskNode(
      'afterMerge',
      'After Merge',
      () => {
        afterMergeCount++;
        return null;
      },
      'end',
    ),
  );
  process.addNode(new EndNode('end', 'End'));

  engine.registerProcess(process);
  await engine.executeProcess('smoke-parallel');

  assert(mergeCount === 1, `merge should run once, ran ${mergeCount} times`);
  assert(afterMergeCount === 1, `afterMerge should run once, ran ${afterMergeCount} times`);
}

// 圆切线必须与半径垂直
{
  const circle = new Circle(new Point(0, 0), 5);
  const externalPoint = new Point(10, 0);
  const tangentPoints = circle.getTangentPoints(externalPoint);

  assert(tangentPoints !== null, 'tangent points should exist for an external point');
  for (const tangentPoint of tangentPoints) {
    const dx = externalPoint.x - tangentPoint.x;
    const dy = externalPoint.y - tangentPoint.y;
    const dot = tangentPoint.x * dx + tangentPoint.y * dy;
    assert(Math.abs(dot) < 1e-6, `tangent point is not perpendicular, dot=${dot}`);
  }
}

// NOT 门默认只需要一个输入
{
  const gate = new LogicGate('NOT');
  gate.setInput(0, true);
  assert(gate.getOutput() === false, 'NOT gate should invert true to false');
}

// 行为树并行节点默认不应因 RUNNING 子节点而失败
{
  const parallel = new BehaviorParallelNode('parallel');
  parallel.addChild(new ActionNode('success', () => BehaviorNodeStatus.SUCCESS));
  parallel.addChild(new ActionNode('running', () => BehaviorNodeStatus.RUNNING));

  const status = parallel.execute({});
  assert(status === BehaviorNodeStatus.RUNNING, `expected RUNNING, got ${status}`);
}

// 优化工具模块应可从包入口导入
assert(typeof NodePool === 'function', 'NodePool should be exported from the package entry');

// 决策条件只能求值一次
{
  const engine = new ProcessEngine();
  const process = new ProcessDefinition('smoke-decision', 'Smoke Decision', 'start');
  let conditionCalls = 0;

  process.addNode(new StartNode('start', 'Start', 'decision'));
  process.addNode(
    new DecisionNode('decision', 'Decision', () => {
      conditionCalls++;
      return 'end';
    }),
  );
  process.addNode(new EndNode('end', 'End'));

  engine.registerProcess(process);
  await engine.executeProcess('smoke-decision');

  assert(conditionCalls === 1, `decision condition should run once, ran ${conditionCalls} times`);
}

console.log('[smoke-dist] built package OK');
