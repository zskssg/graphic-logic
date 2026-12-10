# graphic-logic 代码检查报告

- 检查日期：2026-12-09
- 项目版本：1.0.4
- 检查范围：`src/`、`test/`、构建配置、发布工作流、`docs/`
- 检查方式：全量阅读源码 + `pnpm check` + `pnpm build` + 针对构建产物编写临时脚本复现
- 说明：本次仅做分析与验证，未修改任何源码

## 一、结论摘要

工具链本身是健康的：`pnpm check` 全部通过（lint 0 warning、格式通过、类型检查通过、20 个测试文件 280 个用例全部通过），`pnpm build` 也能成功产出 CJS/ESM/d.ts。

但代码中存在若干**测试未覆盖、且会在真实使用/发布场景中暴露的缺陷**，其中 3 个属于严重级别：

1. **发布产物中 `ForEachNode` 会死循环**：流程实例依赖 `constructor.name` 判断节点类型，而构建开启了 `minify`，类名被压缩成 `ht`/`pt`，判断永远不成立，索引永不递增。
2. **CI 发布流程没有构建步骤**，且 `dist/` 不受版本控制、`package.json` 没有 `prepublishOnly`/`prepare`，打 tag 发布会得到一个缺少 `main` 入口的包。
3. **并行流程的合并节点没有实现 join 语义**，每个分支都会各自执行一遍 merge 及其后续节点。

另外还有一组高/中优先级问题：`ForEachNode` 索引跨实例共享、圆切线公式错误、时间旅行调度器 `undo/redo` 时间方向反了、行为树并行节点默认失败阈值为 0、`TimeCondition` 实际不生效、`LogicGate('NOT')` 默认构造即抛错、取消流程无法中断定时器等。

> **阶段一修复状态（2026-12-09）**
>
> 报告中的 P0/P1（第 1~10 项）已完成修复：发布链路增加 pnpm/build/dist 冒烟；ForEach 改用类型特征判断并按流程上下文隔离索引；并行流程实现 merge join；圆切线改用 `acos`；时间旅行修正 undo/redo 方向与容量索引；行为树并行默认阈值改为“全部失败才失败”；`TimeCondition` 接通 `deltaTime` 并在转换后重置；`LogicGate('NOT')` 默认 1 输入并返回防御性副本；流程取消可中断 Timer/Delay 且按实例隔离。
>
> 验证结果：`pnpm check` 通过（20 个测试文件 / 297 个用例）、`pnpm build` 成功、`pnpm test:dist` 通过。
>
> 第 11~18 项及轻微问题保留在阶段二处理。下文详细章节保留检查时的原始快照，行号以检查时为准。

> **阶段二修复状态（2026-12-09）**
>
> 第 11~18 项已处理：DecisionNode 条件只求值一次；Group/Queue 移除分组/队列时清理已完成 ID；`once` 任务失败后不再重复执行；条件函数异常不再中断调度循环；图形生成器修复 NaN、点数不一致与包围盒；导出 behavior-tree optimization 模块并修复 `PrioritizedBehaviorTree` 根节点重复执行；`ProcessDefinition.addNode` 拒绝重复 ID；`getChildren`/`getTransitions` 返回防御性副本；`Circle.intersectsLine` 支持零长度与完全包含线段；PriorityNode/CircuitBreaker/AsyncNode 若干小问题修复；删除重复的 `Transformation.ts`；同步流程编排文档。
>
> 追加修复（2026-12-09）：`isTestEnvironment` 已能正确识别 Vitest（并有回归测试）；`BaseScheduler` 系列重复任务 ID 现在会抛错，已完成任务 ID 也不可复用；`CocosScheduler` 使用回调正确 `unschedule`，`SchedulerManager` 增加类型校验；同一 `ProcessInstance` 重复执行时会重置 ForEach 索引；`CachedConditionNode` 的 `cacheKey` 参数已生效；`TruncatedConeShapeGenerator` 会补足连接线点数；`SequenceNode`/`SelectorNode` 会从 RUNNING 子节点继续执行，不再重复执行前面的节点；Dynamic/Conditional/Queue/TimeTravel 调度器的 `once` 任务失败后不再重复执行；`DynamicScheduler.updateTask` 可重新调度已完成任务；`LogNode` 构造函数现在同时支持“消息优先”和旧版“名称优先”两种用法，并修复了消息未被正确记录的问题。
>
> 再追加修复（2026-12-09）：所有调度器 tick 使用任务快照并在执行前校验任务仍存在，避免任务回调增删任务导致同帧误执行；QueueScheduler 队列任务失败后不再反复重试；`EasedTransformation` 处理 `totalFrames<=0`；`RadiusTransformation` 保持圆心点不动；`WaveSpreadTransformation` 处理 `maxRadius=0`；整圆 `EllipseShapeGenerator` 不再重复首尾点；`CircleShapeGenerator`/`StarShapeGenerator` 对退化点数做最小钳制。
>
> 最终收尾修复（2026-12-09）：`Line.intersects` 支持共线重叠线段，`Line.contains` 修复零长度线段会包含任意点的错误；状态机重复 `initialize` 会先退出旧状态，`PushdownStateMachine.changeState` 同状态直接返回，`HierarchicalStateMachine` 支持 `defaultChild` 自动展开；调度器在任务回调中 `stop/pause` 后不再调度下一帧；`TimeTravelScheduler` 的 `maxStates` 至少为 1；`RingShapeGenerator` 局部圆环使用实际点包围盒；`ProcessInstance` 只记录一次嵌套错误历史，并显式拒绝同一 merge 节点的并行 join 冲突；`PerformanceMonitor` 改用 reduce 计算最大/最小值，避免大样本展开溢出；`CounterNode` 重置时同步清理上下文计数；`WeightedParallelNode`/`RandomWeightedNode` 正确处理显式 0 权重，全 0 权重时随机节点返回失败。
>
> 仍未改动：`CronNode` 仍是简化实现（文档已明确说明，属于功能限制而非隐藏 bug）；`ProcessEngine` 实例常驻内存、多边形顶点采样、`StaggerTransformation` 的极端延迟参数等属于设计取舍或无效输入场景。
>
> 验证结果：`pnpm check` 通过（23 个测试文件 / 343 个用例）、`pnpm build` 成功、`pnpm test:dist` 通过。

## 二、严重问题（建议优先修复）

### 1. [P0] 发布产物中 ForEach 流程死循环

**位置**
- [ProcessInstance.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessInstance.ts#L89-L97)
- [tsup.config.ts](file:///e:/zsk/graphic-logic/tsup.config.ts#L12)
- [loop-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/loop-nodes.ts#L91-L160)

**原因**

`ProcessInstance.executeNode` 通过字符串比较判断节点类型：

```ts
if (node.constructor.name === 'ForEachContinueNode') {
  const forEachNode = this.definition.getNode((node as any).forEachNodeId);
  if (forEachNode && forEachNode.constructor.name === 'ForEachNode') {
    (forEachNode as any).incrementIndex();
  }
}
```

但 `tsup.config.ts` 配置了 `minify: true`。构建产物中这两个类的导出名变成了 `pt` / `ht`，`constructor.name` 分别为 `"pt"` 和 `"ht"`，比较永远失败。

**复现结果（直接使用 `dist/index.mjs`）**

```text
ForEachNode constructor.name: ht
ForEachContinueNode constructor.name: pt
ForEach 第一次执行: status: error: LOOP_GUARD, bodyCount: 21
```

即循环体被执行 21 次仍未退出，只能靠测试脚本主动抛错终止。

**影响**

所有通过 npm 包使用 `ForEachNode` 的流程都会无限循环（浏览器/Node 中表现为卡死或内存持续增长）。源码测试因为直接 import `src/`、未经过 minify，所以 280 个用例全部通过，掩盖了该问题。

**建议**

- 不要用 `constructor.name` 做类型判断，改用 `instanceof ForEachContinueNode` / `ForEachNode`，或给节点增加 `nodeKind` 字段。
- 构建侧可加 `keepNames: true` 作为兜底，但不应作为唯一手段。
- 增加一个直接 import `dist` 的冒烟测试，避免“源码测试全绿、发布产物不可用”。

---

### 2. [P0] 发布工作流缺少构建步骤，发布包会缺少入口文件

**位置**
- [.github/workflows/npm-publish.yml](file:///e:/zsk/graphic-logic/.github/workflows/npm-publish.yml#L51-L65)
- [package.json](file:///e:/zsk/graphic-logic/package.json#L19-L33)

**原因**

工作流在 tag 触发后依次执行：安装依赖 → lint/format → `npm test` → `npm publish`，**没有 `pnpm build`**。同时：

- `dist/` 已被 `.gitignore` 忽略，`git ls-files dist` 为空，全新 checkout 中不存在 `dist/`；
- `package.json` 没有 `prepare` / `prepublishOnly` / `prepack` 脚本；
- `main` 指向 `./dist/index.js`，`module` 指向 `./dist/index.mjs`。

因此 CI 发布会得到一个没有 `dist` 的包，消费者安装后 `require('graphic-logic')` / `import 'graphic-logic'` 会失败。

此外，仓库使用 pnpm（`packageManager: pnpm@10.30.3`、存在 `pnpm-lock.yaml`），但工作流使用 `npm ci`（没有 `package-lock.json`，会失败后回退 `npm install`），没有利用 pnpm 锁文件，依赖版本不可复现；`npm test` 也没有使用 `test:run` / `check`。

**建议**

- 工作流改为 `pnpm install --frozen-lockfile` → `pnpm check` → `pnpm build` → `pnpm publish`；
- 增加 `prepublishOnly: "pnpm check && pnpm build"` 作为本地发布兜底；
- 在 CI 中增加“安装打包产物后 import 冒烟测试”。

---

### 3. [P1] ForEach 索引跨实例、跨执行共享，第二次执行直接跳过循环

**位置**
- [loop-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/loop-nodes.ts#L91-L159)
- [ProcessDefinition.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessDefinition.ts#L7-L22)

**原因**

`ForEachNode.currentIndex` 是节点实例上的可变状态，而 `ProcessDefinition` 中的节点被所有 `ProcessInstance` 共享。`resetIndex()` 虽然存在，但仓库中没有任何调用点。

**复现结果**

把一个已经“跑完”的 `ForEachNode`（索引为 3）复用于新实例执行：

```text
second execution processed: undefined
```

新实例的集合没有处理任何元素，因为索引仍停留在 3。

**影响**

- 同一个流程定义第二次执行时，ForEach 直接走 exit 分支；
- 两个流程实例并发执行时互相污染索引；
- 属于“第一次能跑、第二次必坏”的隐蔽问题。

**建议**

把迭代索引放入流程实例的 `context`/执行状态中，或在 `ProcessEngine.createInstance`/`ProcessInstance.execute` 开始时重置该流程定义下所有循环节点的状态。

---

### 4. [P1] 并行分支没有合并语义，merge 与后续节点被执行多次

**位置**
- [nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/nodes.ts#L194-L229)
- [ProcessInstance.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessInstance.ts#L109-L112)

**原因**

`ParallelNode` 声明了 `mergeNodeId`，但该字段在仓库中从未被读取。`ProcessInstance` 对每个分支直接递归执行：

```ts
await Promise.all(nextNodeId.map((id) => this.executeNode(id)));
```

分支 A、B 都指向同一个 `merge` 节点时，A 执行一遍 merge，B 再执行一遍 merge，然后两者继续执行 merge 之后的整条链路。

**复现结果（两个分支）**

```text
mergeCount: 2
afterMergeCount: 2
```

**影响**

合并节点中的汇总逻辑、后续任务、副作用、网络请求都会重复执行。并行流程越复杂，重复越严重。

**建议**

实现真正的 join：按 `mergeNodeId` 统计到达分支数，全部到达后只执行一次 merge；或至少在文档中明确“并行分支必须各自结束，不允许共享下游节点”。当前实现与 `mergeNodeId` 的命名/注释不符。

---

### 5. [P1] `Circle.getTangentPoints` 公式错误，返回的不是切点

**位置**
- [Circle.ts](file:///e:/zsk/graphic-logic/src/geometry/Circle.ts#L84-L103)

**原因**

圆心到切点的半径与圆心到外部点连线的夹角应为 `acos(r / d)`，代码使用的是 `asin(r / d)`：

```ts
const angle = Math.asin(this.radius / distance);
```

`asin` 得到的是外部点处的切线与连线的夹角，两者仅在特定比例下相等。

**复现结果**

圆心 `(0,0)`、半径 `5`、外部点 `(10,0)`：

```text
actual:   [[4.3301, -2.5], [4.3301, 2.5]]
expected: [[2.5, 4.3301], [2.5, -4.3301]]
dot(CT, TP): 18.301270  (真正的切点应为 0)
```

现有测试只验证了“切点到圆心距离等于半径”，所以没有发现切点并不在切线上。

**建议**

改为 `Math.acos(this.radius / distance)`，并补充“CT 与 TP 点积为 0 / 切线长度等于 √(d²-r²)”的测试。

## 三、高优先级问题

### 6. [P1] `TimeTravelScheduler` 的 undo/redo 时间方向相反

**位置**
- [TimeTravelScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/TimeTravelScheduler.ts#L131-L140)

**原因**

```ts
const timeDiff = state.time - this.getCurrentTime();
this.pausedElapsed += timeDiff;
```

`pausedElapsed` 在 `getCurrentTime()` 中是被减去的。要回到更早的时间，应让 `pausedElapsed` 增大；当前代码在 `timeDiff` 为负时反而让 elapsed 增大。

**复现结果**

```text
undo 前当前时间: 200
undo 后当前时间（期望 0）: 400
redo 后当前时间（期望 100）: 700
```

**影响**

时间回溯功能完全不可用：undo 会让时间“快进”，redo 会继续累积偏差；同时恢复的 `completedTasks` 与错误的时间组合，会触发本不该执行的任务。

**建议**

改为 `this.pausedElapsed -= timeDiff`，或直接根据 `startTime`/目标时间重新计算偏移，并补充 undo/redo 时间值断言。

---

### 7. [P1] `BehaviorParallelNode` 默认失败阈值为 0，任何非全成功结果都判失败

**位置**
- [composite-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/composite-nodes.ts#L113-L122)
- [composite-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/composite-nodes.ts#L164-L168)

**原因**

构造函数默认 `failureThreshold = 0`，随后判断：

```ts
if (failureCount >= this.failureThreshold) {
  this.setStatus(BehaviorNodeStatus.FAILURE);
```

`failureCount >= 0` 恒为真。因此只要不满足成功阈值，哪怕没有任何子节点失败，也会直接返回 FAILURE。

**复现结果**

```ts
const p = new BehaviorParallelNode('p'); // 默认 successThreshold=2, failureThreshold=0
p.addChild(success);
p.addChild(running);
p.execute({}); // 实际 'failure'，预期 'running'
```

**影响**

默认构造的并行节点无法表达“部分成功、部分运行中”的正常状态；只要存在 RUNNING 子节点，就会错误地终止整棵子树。

**建议**

- 默认失败阈值改为“子节点数量”（全部失败才失败）或至少为 1；
- 或把 0 解释为“不启用失败阈值”；
- 调整判断顺序：先处理 RUNNING，再判断失败阈值。

---

### 8. [P1] `TimeCondition` 在按文档使用时永远不触发

**位置**
- [conditions.ts](file:///e:/zsk/graphic-logic/src/logic/state-machine/conditions.ts#L34-L67)
- [BaseStateMachine.ts](file:///e:/zsk/graphic-logic/src/logic/state-machine/BaseStateMachine.ts#L48-L63)
- [state-machine.md](file:///e:/zsk/graphic-logic/docs/state-machine.md#L52-L60)

**原因**

`TimeCondition.canTransition` 依赖 `context.deltaTime`：

```ts
if (!context.deltaTime) {
  return false;
}
this.elapsedTime += context.deltaTime * 1000;
```

但 `BaseStateMachine.update(deltaTime)` 只把 `deltaTime` 作为参数传给 `state.update(context, deltaTime)`，不会写入 `context.deltaTime`。文档示例中的 `update(context, deltaTime)` 也没有写回上下文。

**复现结果**

按文档方式初始化一个 `TimeCondition(1000)`，连续 `update(0.016)` 200 次（3.2 秒）：

```text
state after 200 updates of 16ms: A   // 期望 B
```

现有测试之所以通过，是因为测试里的 MockState 手动执行了 `context.deltaTime = deltaTime`，属于测试替身掩盖了库本身的缺口。

另外，`TimeCondition` 的累计值在转换成功后不会自动重置，且放在 `AndCondition` 中会被 `every` 的短路跳过累计，导致行为依赖条件顺序。

**建议**

由状态机在每次 update 时统一写入 `context.deltaTime`，或把 `deltaTime` 显式传给 `canTransition`；`TimeCondition` 触发转换后应重置累计时间，并明确其累计策略。

---

### 9. [P1] `new LogicGate('NOT')` 按文档使用会在设置输入时抛错

**位置**
- [LogicGate.ts](file:///e:/zsk/graphic-logic/src/logic/LogicGate.ts#L14-L20)
- [LogicGate.ts](file:///e:/zsk/graphic-logic/src/logic/LogicGate.ts#L112-L116)
- [logic.md](file:///e:/zsk/graphic-logic/docs/logic.md#L64-L72)

**原因**

构造函数默认 `inputCount = 2`，但 `NOT` 门要求恰好 1 个输入。文档中多处示例使用 `new LogicGate('NOT')` 后直接 `setInput(0, true)`。

**复现结果**

```text
new LogicGate('NOT').setInput(0, true)
=> throws: NOT gate requires exactly 1 input
```

**影响**

文档中的基础用法不可用；用户必须知道额外传 `1` 才能创建工作 NOT 门。

**建议**

构造函数按类型设置默认输入数（NOT=1，XOR/XNOR=2，AND/OR/NAND/NOR 可保留 2），并在构造时校验输入数，而不是等到 `setInput` 才抛错。

---

### 10. [P1] 取消流程无法中断正在执行的定时器

**位置**
- [ProcessInstance.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessInstance.ts#L126-L129)
- [timer-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/timer-nodes.ts#L33-L52)
- [timer-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/timer-nodes.ts#L67-L72)

**原因**

`ProcessInstance.cancel()` 只设置 `cancelled` 标志和状态，不会通知当前节点。`executeNode` 正在 `await node.execute()`（例如 TimerNode 的 `setTimeout` Promise），必须等定时器自然结束才会在下一层递归检查 `cancelled`。

**复现结果**

TimerNode 延迟 400ms，执行后 20ms 调用 `cancel()`：

```text
cancel at 20ms but execute returned after ms: 408, status: cancelled
```

**影响**

取消操作不能及时释放资源；长延迟/等待中的流程会继续占用定时器和 Promise。`TimerNode.cancel()` 本身也只 `clearTimeout`，没有 resolve/reject 挂起的 Promise，直接调用会让 `await execute()` 永久悬挂。

**建议**

引入取消令牌（`AbortSignal` 或流程级 token），让可取消节点在 `cancel()` 时清理定时器并 reject；`TimerNode.cancel()` 必须同步结束挂起的 Promise。

## 四、中优先级问题

### 11. DecisionNode 的条件函数被执行两次

**位置**
- [nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/nodes.ts#L176-L188)
- [ProcessInstance.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessInstance.ts#L84-L100)

`DecisionNode.execute()` 调用一次 `condition`，随后 `getNextNodeId()` 又调用一次。复现结果：`decision condition called times: 2`。

如果条件带副作用、依赖随机数或查询外部状态，两次结果可能不一致：实际分支由第二次决定，而 history 中的 result 来自第一次。建议缓存第一次结果并传给 `getNextNodeId`。

### 12. `TimeTravelScheduler` 达到 `maxStates` 后索引错位

**位置**
- [TimeTravelScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/TimeTravelScheduler.ts#L34-L55)

状态队列满后 `shift()` 删除了最旧状态，但 `currentStateIndex--` 把当前索引指到了前一个状态。复现（maxStates=2）：

```text
states: [100, 200]  index: 0   // 当前应为最新状态，索引应为 1
redo at latest state returns: true
```

建议在 `shift` 后保持 `currentStateIndex = timeStates.length - 1`，并补充容量边界测试。

### 13. `GroupScheduler.removeGroup` / `QueueScheduler.removeQueue` 遗留已完成任务 ID

**位置**
- [GroupScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/GroupScheduler.ts#L55-L67)
- [QueueScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/QueueScheduler.ts#L157-L160)

`removeGroup` 先把任务过滤掉，再遍历“剩余任务”去删除 `completedTasks`，被删除的任务永远不会被遍历到。复现：

```text
removeGroup 后重新添加同 id 任务并 tick: count 仍为 1（期望 2）
```

影响：`completedTasks` 持续膨胀（内存泄漏），且同 ID 任务被错误跳过。`removeQueue` 有同样问题。建议在过滤前收集要删除的 ID，或直接按任务列表清理。

### 14. `CronNode` 并未实现 cron 表达式

**位置**
- [timer-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/timer-nodes.ts#L137-L180)

`cronExpression` 只被原样返回，实际行为是固定等待 1000ms 后触发一次，`nextExecution` 也是 `Date.now() + 1000` 的伪值。文档将其列为“基于 cron 表达式的定时执行”，与实现不符。建议明确标记为未实现/TODO，或接入真正的 cron 解析。

### 15. 测试环境探测无效，定时器测试依赖真实等待

**位置**
- [platform-adapter.ts](file:///e:/zsk/graphic-logic/src/logic/process/platform-adapter.ts#L21-L34)

`isTestEnvironment()` 检查 `globalThis.VITEST` / `window.__VITEST__`，但 Vitest 默认提供的是 `process.env.VITEST` / `import.meta.vitest`，当前实现返回 false。证据：测试输出中 `should execute CronNode` 实际耗时 1015ms，说明走了真实 `setTimeout`。

影响：测试慢且受定时器抖动影响；`TimerNode`/`DelayNode` 的“测试环境立即返回”分支从未被覆盖。

### 16. 图形生成器存在 NaN、点数不一致与包围盒错误

已复现的具体问题：

| 生成器 | 问题 | 复现结果 |
| --- | --- | --- |
| [SectorShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/SectorShapeGenerator.ts#L41-L94) | `pointCount=3` 时每条半径只有 1 个点，`i/(count-1)` 得到 `0/0` | 产生 `[NaN, NaN]` |
| [SectorShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/SectorShapeGenerator.ts#L100-L144) | 45°~135° 扇形跨越 90°，但 `angleRange > π/2` 不成立，未把 90° 方向纳入包围盒 | 实际 y 最大 9.877，包围盒 bottom 仅 7.071 |
| [SemiCircleShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/SemiCircleShapeGenerator.ts#L52-L59) | 半圆仍返回整圆包围盒 | bbox 高度 20，实际 y 范围仅 0~9.85 |
| [EllipseShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/EllipseShapeGenerator.ts#L71-L80) | 旋转后包围盒用 `|rx·cos|+|ry·sin|`，是保守上界而非最小包围盒；45° 时明显偏大 | bbox 宽 127.28，实际 x 范围约 94.83 |
| [RectangleShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/RectangleShapeGenerator.ts#L14-L20) | `pointCount < 8` 时 `edgePoints < 2`，直接返回空数组 | 请求 4 个点得到 0 个；请求 8 个得到 5 个 |
| [RingShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/RingShapeGenerator.ts#L46-L115) | 点数分配后余数不足，连接线循环 `j=1; j<1` 不执行 | 请求 32 个点得到 24 个，且没有内外圆连接点 |
| [WaveShapeGenerator.ts](file:///e:/zsk/graphic-logic/src/animation/generators/WaveShapeGenerator.ts#L41-L69) | `pointCount=1` 或 `wavelength=0` 时除零 | 得到 `[NaN, NaN]` |

建议为所有生成器补充最小点数、参数为 0、角度跨越 2π 等边界测试；包围盒应基于实际极值计算，而不是解析近似。

### 17. 行为树优化模块未导出，但文档声称可从包中导入

**位置**
- [behavior-tree/index.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/index.ts#L1-L27)
- [optimization/index.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/optimization/index.ts)
- [behavior-tree.md](file:///e:/zsk/graphic-logic/docs/behavior-tree.md#L1124-L1156)

`behavior-tree/index.ts` 没有 `export * from './optimization'`，构建产物的 `index.d.ts` 中也没有 `NodePool`、`ContextPool`、`PerformanceMonitor`、`BehaviorTreeOptimizer`、`PrioritizedBehaviorTree`，但文档示例写的是：

```ts
import { NodePool } from 'graphic-logic';
```

消费者会得到 undefined/编译错误。另外，内部实现中 `PrioritizedBehaviorTree.execute` 会把根节点和所有子孙节点一起排序后逐个执行，根节点执行时又会遍历其子树，存在子树重复执行的问题。建议补上导出并修正 `PrioritizedBehaviorTree`，或从文档中移除。

### 18. `LogicGate` 的 inputs/outputs getter 是浅拷贝，可绕过输出重算

**位置**
- [LogicGate.ts](file:///e:/zsk/graphic-logic/src/logic/LogicGate.ts#L28-L36)

`inputs` 返回 `[...this._inputs]`，数组是新的，但元素仍是内部对象。用户可以：

```ts
const gate = new LogicGate('AND', 2);
gate.inputs[0].value = true;
gate.inputs[1].value = true;
gate.getOutput(); // 仍为 false
```

这绕过了 `setInput` 中的 `updateOutput()`，导致输入与输出不一致。建议返回冻结副本或只读结构，文档中明确不能直接修改。

## 五、轻微问题与代码质量项

| 位置 | 问题 |
| --- | --- |
| [ProcessDefinition.ts](file:///e:/zsk/graphic-logic/src/logic/process/ProcessDefinition.ts#L45-L65) | “检查节点 ID 唯一”永远不可能失败：`Map` 的 key 本身唯一，重复 `addNode` 是静默覆盖（已验证 `validate()` 返回 true，后一个节点覆盖前一个） |
| [BaseScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/BaseScheduler.ts#L50-L64) | 两个任务使用同一个自定义 ID 时只会执行一个；`once` 任务抛错后不会加入 `completedTasks`，每个 tick 重复执行并重复打印错误（已验证 3 tick 执行 3 次） |
| [ConditionalScheduler.ts](file:///e:/zsk/graphic-logic/src/logic/scheduler/ConditionalScheduler.ts#L65-L84) | `condition()` 在 try/catch 之外，抛错会让 `tick` 中断且不再调度下一帧，调度器静默停止 |
| [nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/nodes.ts#L84-L90) / [BaseStateMachine.ts](file:///e:/zsk/graphic-logic/src/logic/state-machine/BaseStateMachine.ts#L134-L136) | `getChildren()` / `getTransitions()` 返回内部数组引用，外部可直接修改内部状态 |
| [Circle.ts](file:///e:/zsk/graphic-logic/src/geometry/Circle.ts#L58-L77) | 线段完全在圆内（或长度为 0 且点在圆内）时返回 false；若“相交”语义包含重叠/包含，这是错误。已验证 `(-1,0)-(1,0)` 在半径 5 的圆内返回 false |
| [extended-composite-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/extended-composite-nodes.ts#L13-L30) | `PriorityNode` 把 ERROR 当作普通失败继续尝试下一个子节点，最终统一返回 FAILURE，丢失 ERROR 语义 |
| [extended-decorator-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/extended-decorator-nodes.ts#L132-L143) | `CircuitBreakerNode` 从 OPEN 转到 HALF_OPEN 的当次 `break` 后会落到默认 FAILURE，注释声称“继续执行 HALF_OPEN 逻辑”但实际要等下一 tick |
| [extended-leaf-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/extended-leaf-nodes.ts#L22-L54) | `AsyncNode.reset()` 后，之前挂起的 Promise 完成时仍会写回 `result`，可能污染下一次执行状态 |
| [optimization/index.ts](file:///e:/zsk/graphic-logic/src/logic/behavior-tree/optimization/index.ts#L116-L156) | `CachedConditionNode` 仅按上下文对象引用缓存，上下文内容变化后仍返回旧结果 |
| [Transformation.ts](file:///e:/zsk/graphic-logic/src/animation/transformations/Transformation.ts) | 与 `base.ts` + 各独立变换文件重复的旧副本，未被 `index.ts` 导出，也未在任何地方 import，属于死代码，且两份实现已开始分叉 |
| [timer-nodes.ts](file:///e:/zsk/graphic-logic/src/logic/process/timer-nodes.ts#L79-L131) | `DelayNode` 的 `setTimeout` 没有保存句柄，无法取消 |
| [docs/process-orchestration.md](file:///e:/zsk/graphic-logic/docs/process-orchestration.md#L59-L60) | 文档大量使用不存在的 `engine.execute(processInstance)`；`ProcessEngine` 实际只有 `executeProcess(processId, context?)`，且 `ProcessInstance` 构造函数签名为 `(id, definition, context?)`，示例不可运行 |
| [docs/process-orchestration.md](file:///e:/zsk/graphic-logic/docs/process-orchestration.md#L108-L120) | `new LoopNode(...)` 的第三个参数传了字符串 `'counter < 5'`，实际参数类型是 `(context) => boolean` |

## 六、工具链与测试评估

| 检查项 | 结果 |
| --- | --- |
| `pnpm lint:ci` | 通过，0 warning / 0 error（99 文件） |
| `pnpm format:check` | 通过（100 文件） |
| `pnpm typecheck` | 通过 |
| `pnpm test:run` | 通过，20 个文件 / 280 个用例 |
| `pnpm build` | 成功，产出 CJS + ESM + d.ts |

测试体系的主要盲区：

1. **测试直接 import `src/`，没有针对 `dist/` 的测试**，因此 minify 导致的 `constructor.name` 问题完全不可见。
2. **缺少“同一流程定义执行两次/并发执行”的用例**，ForEach 共享索引问题未被发现。
3. **并行流程测试只断言 `merged === true`**，没有断言 merge 执行次数，重复执行被掩盖。
4. **时间条件测试手动写 `context.deltaTime`**，掩盖了状态机没有传递 deltaTime 的问题。
5. **几何测试只检查不变量（如切点到圆心距离）**，没有检查真正定义（切线与半径垂直）。
6. 缺少生成器最小点数、零参数、角度跨越等边界测试。

## 七、建议的修复顺序

1. **先修发布链路**：CI 增加 `build`，改用 pnpm，增加 dist 冒烟测试；避免继续发布不可用的包。
2. **修 ForEach 两个问题**：类型判断改用 `instanceof`/节点标识；索引下放到流程实例。
3. **修并行流程 join**：按 `mergeNodeId` 实现一次性合并。
4. **修几何切线公式**：`asin` → `acos`，并补垂直性断言。
5. **修时间旅行符号**与行为树并行默认阈值。
6. **修 TimeCondition 的 deltaTime 传递**、LogicGate NOT 默认值、取消机制。
7. 再处理调度器 ID 清理、图形生成器边界、文档同步与死代码。

> 本报告中的“已复现”结论均基于 `pnpm build` 后的 `dist/index.mjs` 或源码静态路径验证；验证脚本为临时文件，已删除。
