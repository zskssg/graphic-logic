# 流程编排模块

流程编排模块提供了强大的流程定义和执行功能，支持多种节点类型、定时器、循环和模板复用机制。

## 安装

```bash
pnpm add graphic-logic
```

## 核心组件

### 流程定义（ProcessDefinition）
用于定义流程的结构和节点。

### 流程实例（ProcessInstance）
流程的运行时实例，保存流程状态。

### 流程引擎（ProcessEngine）
执行流程的核心引擎，负责节点的调度和执行。

### 节点类型
- **基础节点**：StartNode、EndNode、TaskNode
- **定时器节点**：TimerNode、DelayNode、CronNode
- **循环节点**：LoopNode、ContinueNode、ForEachNode、ForEachContinueNode

### 流程模板
- **ProcessTemplate**：参数化的流程模板
- **ProcessTemplateManager**：模板管理器

## 基本用法

### 创建简单流程

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode
} from 'graphic-logic';

// 创建流程定义
const processDefinition = new ProcessDefinition('simple-process', 'Simple Process', 'start');

// 添加节点
processDefinition.addNode(new StartNode('start', 'Start', 'task1'));
processDefinition.addNode(new TaskNode('task1', 'Task 1', 'end'));
processDefinition.addNode(new EndNode('end', 'End'));

// 创建流程实例
const processInstance = new ProcessInstance('instance-id', processDefinition);

// 创建流程引擎
const engine = new ProcessEngine();

// 执行流程
const result = await processInstance.execute();
console.log('流程执行结果:', result);
```

### 使用定时器节点

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TimerNode,
  DelayNode,
  CronNode
} from 'graphic-logic';

// 创建包含定时器的流程
const processDefinition = new ProcessDefinition('timer-process', 'Timer Process', 'start');

// 添加节点
processDefinition.addNode(new StartNode('start', 'Start', 'timer'));
processDefinition.addNode(new TimerNode('timer', 'Timer', 1000, 'delay'));
processDefinition.addNode(new DelayNode('delay', 'Delay', 2000, 'end'));
processDefinition.addNode(new EndNode('end', 'End'));

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition);
const engine = new ProcessEngine();
await processInstance.execute();
```

> 说明：`CronNode` 使用 5 字段 cron 表达式（分 时 日 月 周），支持 `*`、`?`、列表、范围与步长，按本地时间计算下一次执行时间。表达式非法或 5 年内无匹配时间时会抛错。

### Cron 表达式

```typescript
import { matchesCron, nextCronTime, parseCronExpression } from 'graphic-logic';

const fields = parseCronExpression('*/15 9-17 * * 1-5');
console.log(fields.minutes); // [0, 15, 30, 45]

const next = nextCronTime('0 9 * * 1-5', new Date(2026, 0, 1));
console.log(matchesCron('0 9 * * 1-5', new Date(2026, 0, 5, 9, 0))); // true
console.log(next);
```

支持的语法：

- `*` / `?`：任意值
- `1,3,5`：列表
- `9-17`：范围
- `*/15`、`10-20/2`：步长
- 星期 `0-6`，其中 `0` 和 `7` 都表示周日

Cron 使用本地时间，不支持秒、时区、`JAN` / `MON` 别名和 `L` / `W` / `#` 扩展语法。

### 使用循环节点

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode,
  LoopNode,
  ContinueNode
} from 'graphic-logic';

// 创建循环流程
const processDefinition = new ProcessDefinition('loop-process', 'Loop Process', 'start');

// 添加节点
processDefinition.addNode(new StartNode('start', 'Start', 'loop'));
processDefinition.addNode(
  new LoopNode('loop', 'Loop', (context) => (context.counter || 0) < 5, 'task', 'end'),
);
processDefinition.addNode(new TaskNode('task', 'Task', () => {}, 'continue'));
processDefinition.addNode(new ContinueNode('continue', 'Continue', 'loop'));
processDefinition.addNode(new EndNode('end', 'End'));

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition, { counter: 0 });
const engine = new ProcessEngine();
await processInstance.execute();
```

### 使用ForEach节点

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode,
  ForEachNode,
  ForEachContinueNode
} from 'graphic-logic';

// 创建ForEach流程
const processDefinition = new ProcessDefinition('foreach-process', 'ForEach Process', 'start');

// 添加节点
processDefinition.addNode(new StartNode('start', 'Start', 'foreach'));
processDefinition.addNode(new ForEachNode('foreach', 'ForEach', 'items', 'currentItem', 'task', 'end'));
processDefinition.addNode(new TaskNode('task', 'Process Item', () => {}, 'continue'));
processDefinition.addNode(new ForEachContinueNode('continue', 'Continue', 'foreach'));
processDefinition.addNode(new EndNode('end', 'End'));

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition, { 
  items: ['item1', 'item2', 'item3'] 
});
const engine = new ProcessEngine();
await processInstance.execute();
```

## 流程模板

### 创建和使用模板

```typescript
import { 
  ProcessDefinition,
  ProcessTemplate,
  ProcessTemplateManager,
  StartNode,
  EndNode,
  TaskNode
} from 'graphic-logic';

// 创建模板
const template = new ProcessTemplate('hello-world', 'Hello World Template', (params) => {
  const process = new ProcessDefinition('hello-process', 'Hello Process', 'start');
  process.addNode(new StartNode('start', 'Start', 'greet'));
  process.addNode(new TaskNode('greet', `Greet ${params.name}`, 'end'));
  process.addNode(new EndNode('end', 'End'));
  return process;
}, 'A simple hello world template');

// 设置默认参数
template.setDefaultParameters({ name: 'World' });

// 创建模板管理器
const templateManager = new ProcessTemplateManager();
templateManager.registerTemplate(template);

// 使用模板创建流程
const processDefinition = templateManager.createProcess('hello-world', { name: 'User' });

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition);
const engine = new ProcessEngine();
await processInstance.execute();
```

### 模板管理

```typescript
import { ProcessTemplateManager } from 'graphic-logic';

const templateManager = new ProcessTemplateManager();

// 获取所有模板
const templates = templateManager.getTemplates();
console.log('Available templates:', templates.map(t => t.name));

// 获取特定模板
const template = templateManager.getTemplate('hello-world');

// 检查模板是否存在
const exists = templateManager.hasTemplate('hello-world');

// 卸载模板
templateManager.unregisterTemplate('hello-world');
```

## 高级用法

### 组合流程

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode,
  TimerNode,
  LoopNode,
  ContinueNode
} from 'graphic-logic';

// 创建复杂流程
const processDefinition = new ProcessDefinition('complex-process', 'Complex Process', 'start');

// 添加节点
processDefinition.addNode(new StartNode('start', 'Start', 'timer'));
processDefinition.addNode(new TimerNode('timer', 'Wait for 1 second', 1000, 'loop'));
processDefinition.addNode(
  new LoopNode('loop', 'Loop 3 times', (context) => (context.count || 0) < 3, 'task', 'end'),
);
processDefinition.addNode(new TaskNode('task', 'Process task', () => {}, 'continue'));
processDefinition.addNode(new ContinueNode('continue', 'Continue loop', 'loop'));
processDefinition.addNode(new EndNode('end', 'End'));

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition, { count: 0 });
const engine = new ProcessEngine();
await processInstance.execute();
```

### 上下文管理

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode
} from 'graphic-logic';

// 创建流程
const processDefinition = new ProcessDefinition('context-process', 'Context Process', 'start');
processDefinition.addNode(new StartNode('start', 'Start', 'task1'));
processDefinition.addNode(new TaskNode('task1', 'Task 1', 'task2'));
processDefinition.addNode(new TaskNode('task2', 'Task 2', 'end'));
processDefinition.addNode(new EndNode('end', 'End'));

// 自定义TaskNode实现
class CustomTaskNode extends TaskNode {
  public execute(context: any): any {
    // 修改上下文
    context[this.id] = 'completed';
    context.counter = (context.counter || 0) + 1;
    return { task: this.id, status: 'completed' };
  }
}

// 添加自定义节点
processDefinition.addNode(new CustomTaskNode('task1', 'Custom Task 1', 'task2'));
processDefinition.addNode(new CustomTaskNode('task2', 'Custom Task 2', 'end'));

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition, { initial: 'value' });
const engine = new ProcessEngine();
const result = await processInstance.execute();

console.log('Final context:', processInstance.context);
```

## 事件监听

`ProcessInstance` 支持 `on` / `off` / `once`：

```typescript
const instance = new ProcessInstance('instance', processDefinition, {});

instance.on('node:enter', ({ nodeId, nodeName }) => {
  console.log('enter', nodeId, nodeName);
});
instance.on('node:exit', ({ nodeId, result }) => {
  console.log('exit', nodeId, result);
});
instance.on('node:error', ({ nodeId, error }) => {
  console.error('error', nodeId, error);
});
instance.on('status:change', ({ status }) => {
  console.log('status', status);
});
instance.on('complete', ({ context }) => {
  console.log('complete', context);
});
instance.on('cancel', ({ context }) => {
  console.log('cancel', context);
});

await instance.execute();
```

## 快照与恢复

`getSnapshot()` 返回包含状态、当前节点、上下文与历史的快照；`restoreSnapshot()` 恢复到指定实例；`resume()` 从当前节点继续执行。

```typescript
const snapshot = instance.getSnapshot();

const restored = new ProcessInstance('restored', processDefinition, {});
restored.restoreSnapshot(snapshot);
await restored.resume();
```

限制：

- `context` 需要可 JSON 序列化；日期会变成字符串，函数与循环引用不会保留。
- `resume()` 从 `currentNodeId` 继续，当前节点会被再次执行；建议在节点边界或 `node:enter` 事件中保存快照。
- 并行分支执行中的快照不保证可恢复。
- 快照不包含流程定义；恢复前需要先重建 `ProcessDefinition`。

## 平台兼容性

流程编排模块是完全平台无关的，可以在以下环境中使用：

- ✅ **浏览器** - 原生支持
- ✅ **Node.js** - 原生支持
- ✅ **Cocos Creator** - 完全兼容
- ✅ **Unity** - 通过JavaScript支持
- ✅ **Web Worker** - 原生支持

## 注意事项

1. **异步执行** - 流程引擎支持异步节点执行，使用Promise处理
2. **错误处理** - 节点执行出错时会抛出异常，需要适当处理
3. **内存管理** - 长时间运行的流程需要注意内存使用
4. **定时器清理** - 使用定时器节点时，确保在不需要时清理定时器
5. **上下文隔离** - 每个流程实例有独立的上下文，不会相互影响

## 性能优化

1. **避免深度嵌套** - 过深的流程嵌套可能影响性能
2. **合理使用循环** - 避免无限循环，设置合理的循环条件
3. **复用模板** - 使用流程模板减少重复代码
4. **异步优化** - 异步节点执行时避免阻塞主线程

## 调试技巧

1. **查看流程状态** - 使用 `processInstance.status` 查看当前状态
2. **监听节点执行** - 使用 `on('node:enter')`、`on('node:error')` 等事件
3. **日志记录** - 在关键节点添加日志记录
4. **上下文检查** - 定期检查流程上下文状态
5. **快照对比** - 保存关键节点快照，定位状态变化

## 扩展建议

1. **自定义节点** - 继承 BaseProcessNode 创建自定义节点类型
2. **可视化编辑器** - 基于流程定义构建图形化编排界面
3. **远程执行** - 将流程实例调度到 Worker 或服务端执行
4. **指标与追踪** - 采集节点耗时、失败率与执行链路

## 可视化导出

流程定义可以导出为 Mermaid 流程图或 DOT：

```typescript
import {
  EndNode,
  ProcessDefinition,
  StartNode,
  TaskNode,
  processToDot,
  processToMermaid,
} from 'graphic-logic';

const process = new ProcessDefinition('demo', 'Demo', 'start');
process.addNode(new StartNode('start', 'Start', 'task'));
process.addNode(new TaskNode('task', 'Task', () => null, 'end'));
process.addNode(new EndNode('end', 'End'));

console.log(processToMermaid(process));
console.log(processToDot(process));
```

导出使用节点的静态后继：

- 内置节点已实现 `getStaticNextNodeIds()`。
- `DecisionNode` 的后继取决于运行时条件，图中会标记为“动态分支”。
- 自定义节点如需出现在导出图中，实现 `getStaticNextNodeIds(): string[]`。
- 后继节点不存在时会生成 `missing_*` / `note` 占位节点，便于发现配置错误。

## 完整示例

```typescript
import { 
  ProcessDefinition, 
  ProcessInstance, 
  ProcessEngine,
  StartNode,
  EndNode,
  TaskNode,
  TimerNode,
  LoopNode,
  ContinueNode,
  ProcessTemplate,
  ProcessTemplateManager
} from 'graphic-logic';

// 创建流程模板
const template = new ProcessTemplate('workflow-template', 'Workflow Template', (params) => {
  const process = new ProcessDefinition('workflow', 'Workflow', 'start');
  
  process.addNode(new StartNode('start', 'Start', 'timer'));
  process.addNode(new TimerNode('timer', 'Wait', params.delay || 1000, 'loop'));
  process.addNode(
    new LoopNode(
      'loop',
      'Loop',
      (context) => (context.counter || 0) < (params.iterations || 5),
      'task',
      'end',
    ),
  );
  process.addNode(new TaskNode('task', 'Process', () => {}, 'continue'));
  process.addNode(new ContinueNode('continue', 'Continue', 'loop'));
  process.addNode(new EndNode('end', 'End'));
  
  return process;
});

// 使用模板
const templateManager = new ProcessTemplateManager();
templateManager.registerTemplate(template);

const processDefinition = templateManager.createProcess('workflow-template', {
  delay: 500,
  iterations: 3
});

// 执行流程
const processInstance = new ProcessInstance('instance-id', processDefinition, { counter: 0 });
const engine = new ProcessEngine();

try {
  const result = await processInstance.execute();
  console.log('流程执行成功:', result);
  console.log('最终上下文:', processInstance.context);
} catch (error) {
  console.error('流程执行失败:', error);
}
```