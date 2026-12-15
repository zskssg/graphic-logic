import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import {
  ActionNode,
  AlwaysTrueCondition,
  ArrowShapeGenerator,
  BaseStateMachine,
  BehaviorNodeStatus,
  BehaviorParallelNode,
  BehaviorTree,
  BezierCurve,
  Circle,
  CronNode,
  DecisionNode,
  EasingFunction,
  Ellipse,
  EndNode,
  EventEmitter,
  ForEachContinueNode,
  ForEachNode,
  LogicCircuit,
  LogicGate,
  NodePool,
  ParallelNode,
  PathShapeGenerator,
  Point,
  Polygon,
  ProcessDefinition,
  ProcessEngine,
  ProcessInstance,
  RoundedRectangleShapeGenerator,
  ShapeTimeline,
  StartNode,
  TaskNode,
  Transform2D,
  Vector,
  behaviorTreeToMermaid,
  nextCronTime,
  pointsToSvgPath,
  processToMermaid,
  renderSvgFrame,
  stateMachineToMermaid,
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

// SVG 渲染器应可从包入口使用
{
  const path = pointsToSvgPath([new Point(0, 0), new Point(10, 10)]);
  assert(path === 'M 0 0 L 10 10', `unexpected svg path: ${path}`);

  const svg = renderSvgFrame([new Point(0, 0), new Point(10, 10)]);
  assert(
    svg.includes('<svg') && svg.includes('<path'),
    'renderSvgFrame should return svg markup',
  );
}

// 逻辑电路应正确求值并生成真值表
{
  const circuit = new LogicCircuit();
  circuit.addGate('A', new LogicGate('AND', 1));
  circuit.addGate('B', new LogicGate('AND', 1));
  circuit.addGate('and', new LogicGate('AND', 2));
  circuit.connect('A', 'and', 0, 0);
  circuit.connect('B', 'and', 0, 1);

  assert(circuit.evaluate({ A: [true], B: [true] })['and'] === true, 'AND circuit should output true');
  assert(circuit.toTruthTable().length === 4, 'truth table should have 4 rows');
  assert(
    circuit.toBooleanExpression('and') === '(A[0] & B[0])',
    'unexpected boolean expression',
  );
}

// 状态机应可导出 Mermaid
{
  const machine = new BaseStateMachine({});
  const state = (name) => ({
    name,
    enter() {},
    update() {},
    exit() {},
  });

  machine.addState(state('Idle'));
  machine.addState(state('Running'));
  machine.addTransition({
    from: 'Idle',
    to: 'Running',
    condition: new AlwaysTrueCondition(),
    label: 'start',
  });

  const mermaid = stateMachineToMermaid(machine);
  assert(mermaid.includes('stateDiagram-v2'), 'state machine mermaid header missing');
  assert(mermaid.includes('s0 --> s1: start'), 'state machine mermaid transition missing');
}

// 流程定义应可导出 Mermaid
{
  const process = new ProcessDefinition('smoke-export', 'Smoke Export', 'start');
  process.addNode(new StartNode('start', 'Start', 'task'));
  process.addNode(new TaskNode('task', 'Task', () => null, 'end'));
  process.addNode(new EndNode('end', 'End'));

  const mermaid = processToMermaid(process);
  assert(mermaid.includes('flowchart TD'), 'process mermaid header missing');
  assert(mermaid.includes('n0 --> n1'), 'process mermaid edge missing');
}

// 行为树应可导出 Mermaid
{
  const root = new ActionNode('root', () => BehaviorNodeStatus.SUCCESS, 'Root');
  const tree = new BehaviorTree('smoke-tree', 'Smoke Tree', root);

  const mermaid = behaviorTreeToMermaid(tree);
  assert(mermaid.includes('flowchart TD'), 'behavior tree mermaid header missing');
  assert(mermaid.includes('n0'), 'behavior tree mermaid node missing');
}

// EventEmitter 应可从包入口使用
{
  const emitter = new EventEmitter();
  let received = 0;

  emitter.on('ping', () => {
    received += 1;
  });
  emitter.emit('ping', undefined);

  assert(received === 1, `EventEmitter should dispatch once, got ${received}`);
}

// 流程事件与快照
{
  const process = new ProcessDefinition('smoke-events', 'Smoke Events', 'start');
  process.addNode(new StartNode('start', 'Start', 'task'));
  process.addNode(new TaskNode('task', 'Task', () => null, 'end'));
  process.addNode(new EndNode('end', 'End'));

  const instance = new ProcessInstance('smoke-instance', process, {});
  let enterCount = 0;
  instance.on('node:enter', () => {
    enterCount += 1;
  });

  await instance.execute();
  assert(enterCount === 3, `expected 3 node enter events, got ${enterCount}`);
  assert(instance.status === 'completed', `expected completed, got ${instance.status}`);

  const snapshot = instance.getSnapshot();
  const restored = new ProcessInstance('smoke-restored', process, {});
  restored.restoreSnapshot(snapshot);

  assert(restored.status === 'completed', 'snapshot status should restore');
  assert(
    restored.getHistory().length === snapshot.history.length,
    'snapshot history should restore',
  );
}

// 状态机事件
{
  const machine = new BaseStateMachine({});
  const state = (name) => ({ name, enter() {}, update() {}, exit() {} });

  machine.addState(state('Idle'));
  machine.addState(state('Running'));
  machine.addTransition({
    from: 'Idle',
    to: 'Running',
    condition: new AlwaysTrueCondition(),
    label: 'start',
  });

  let entered = 0;
  machine.on('state:enter', () => {
    entered += 1;
  });
  machine.initialize('Idle');
  machine.update(1);

  assert(entered === 2, `expected 2 state enter events, got ${entered}`);
  assert(machine.currentState === 'Running', 'state machine should transition');
}

// Cron 解析与节点
{
  const next = nextCronTime('0 0 * * *', new Date(2026, 0, 1, 12, 0));
  assert(next.getDate() === 2 && next.getHours() === 0, 'nextCronTime should compute next midnight');

  const engine = new ProcessEngine();
  const process = new ProcessDefinition('smoke-cron', 'Smoke Cron', 'start');
  process.addNode(new StartNode('start', 'Start', 'cron'));
  process.addNode(new CronNode('cron', 'Cron', '* * * * *', 'end'));
  process.addNode(new EndNode('end', 'End'));
  engine.registerProcess(process);

  await engine.executeProcess('smoke-cron');
}

// 几何扩展
{
  const vector = new Vector(3, 4);
  assert(Math.abs(vector.length() - 5) < 1e-6, 'Vector length should be 5');

  const square = new Polygon([
    new Point(0, 0),
    new Point(10, 0),
    new Point(10, 10),
    new Point(0, 10),
  ]);
  assert(Math.abs(square.area() - 100) < 1e-6, 'Polygon area should be 100');

  const ellipse = new Ellipse(new Point(0, 0), 4, 3);
  assert(Math.abs(ellipse.area - 12 * Math.PI) < 1e-6, 'Ellipse area mismatch');

  const curve = new BezierCurve([new Point(0, 0), new Point(10, 0)]);
  const midpoint = curve.pointAt(0.5);
  assert(midpoint.x === 5 && midpoint.y === 0, 'Bezier midpoint mismatch');

  const transformed = Transform2D.translation(10, 20).apply(new Point(1, 2));
  assert(transformed.x === 11 && transformed.y === 22, 'Transform2D translation mismatch');
}

// 动画扩展
{
  const pathPoints = new PathShapeGenerator(
    new BezierCurve([new Point(0, 0), new Point(10, 0)]),
    5,
  ).generatePoints();
  assert(pathPoints.length === 5, 'PathShapeGenerator should generate 5 points');

  const rounded = new RoundedRectangleShapeGenerator(
    new Point(0, 0),
    10,
    10,
    2,
    8,
  ).generatePoints();
  assert(rounded.length === 8, 'RoundedRectangleShapeGenerator should generate 8 points');

  const arrow = new ArrowShapeGenerator(new Point(0, 0), new Point(100, 0)).generatePoints();
  assert(arrow.length === 20, 'ArrowShapeGenerator should generate 20 points');

  const timeline = new ShapeTimeline()
    .addKeyframe(0, [new Point(0, 0)])
    .addKeyframe(10, [new Point(10, 0)]);
  const middle = timeline.getFrame(5)[0];
  assert(middle.x === 5, 'ShapeTimeline midpoint should be 5');

  const easedTimeline = new ShapeTimeline([
    { frame: 0, points: [new Point(0, 0)] },
    { frame: 10, points: [new Point(10, 0)], easing: EasingFunction.EASE_IN_CUBIC },
  ]);
  const eased = easedTimeline.getFrame(5)[0];
  assert(Math.abs(eased.x - 1.25) < 1e-6, 'ShapeTimeline cubic easing mismatch');
}

// CJS 产物应可 require
{
  const require = createRequire(import.meta.url);
  const cjs = require('../dist/index.js');

  assert(
    cjs !== undefined && typeof cjs.Point === 'function',
    'CJS bundle should expose Point',
  );
}

// IIFE 产物应可通过 <script> 暴露 GraphicLogic
{
  const iifePath = new URL('../dist/index.global.js', import.meta.url);
  const iifeCode = readFileSync(iifePath, 'utf8');
  const context = { console };
  const exported = runInNewContext(`${iifeCode}\n;GraphicLogic`, context);

  assert(
    exported !== undefined &&
      typeof exported.Point === 'function' &&
      typeof exported.ShapeTimeline === 'function',
    'IIFE bundle should expose GraphicLogic classes',
  );
}

console.log('[smoke-dist] built package OK');
