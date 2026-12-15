# 逻辑电路模块

逻辑电路模块在 `LogicGate` 之上提供电路级能力：连接管理、拓扑求值、真值表与布尔表达式导出。

## 安装

```bash
pnpm add graphic-logic
```

## 核心概念

`LogicCircuit` 管理多个带 ID 的逻辑门：

- **源门**：没有任何输入连接的门，它的输入由外部提供。
- **非源门**：至少有一个输入连接的门，它的每个输入都必须被连接。
- 每个输入只能有一个驱动源，重复连接会抛错。
- 电路必须是有向无环图，存在环路时 `validate()` 会抛错。

由于 `LogicGate` 没有单独的“输入引脚”类型，示例中使用单输入 `AND` 门作为外部输入源。单输入 `AND` 的输出等于输入本身。

## 基本用法

```typescript
import { LogicCircuit, LogicGate } from 'graphic-logic';

const circuit = new LogicCircuit();

// 两个外部输入源
circuit.addGate('A', new LogicGate('AND', 1));
circuit.addGate('B', new LogicGate('AND', 1));

// A AND B
circuit.addGate('and', new LogicGate('AND', 2));
circuit.connect('A', 'and', 0, 0);
circuit.connect('B', 'and', 0, 1);

// 求值
const outputs = circuit.evaluate({
  A: [true],
  B: [true],
});

console.log(outputs.and); // true
```

## 真值表

`toTruthTable()` 会枚举所有源门输入组合：

```typescript
const rows = circuit.toTruthTable();

console.log(rows);
// [
//   { inputs: { A: [false], B: [false] }, outputs: { A: false, B: false, and: false } },
//   { inputs: { A: [false], B: [true] },  outputs: { A: false, B: true,  and: false } },
//   { inputs: { A: [true],  B: [false] }, outputs: { A: true,  B: false, and: false } },
//   { inputs: { A: [true],  B: [true] },  outputs: { A: true,  B: true,  and: true  } },
// ]
```

默认最多允许 16 个外部输入，超过时抛出 `RangeError`。可以通过 `maxInputs` 调整：

```typescript
const rows = circuit.toTruthTable({ maxInputs: 20 });
```

## 布尔表达式

```typescript
console.log(circuit.toBooleanExpression('and')); // (A[0] & B[0])
```

多级电路的表达式会自动展开：

```typescript
circuit.addGate('not', new LogicGate('NOT'));
circuit.connect('and', 'not');

console.log(circuit.toBooleanExpression('not')); // !((A[0] & B[0]))
```

表达式使用以下符号：

| 门类型 | 符号 |
| --- | --- |
| AND | `&` |
| OR | `\|` |
| NOT / NAND / NOR / XNOR | `!` |
| XOR | `^` |

## 连接管理

```typescript
// 断开连接
circuit.disconnect('A', 'and', 0, 0);

// 移除门及其相关连接
circuit.removeGate('A');

// 查看连接
console.log(circuit.getConnections());

// 校验环路与未连接输入
circuit.validate();
```

## 与可视化结合

电路本身可以配合 Mermaid / DOT 导出展示状态机、流程与行为树；单帧点集可以通过 SVG 渲染器输出：

```typescript
import { Point, pointsToSvgPath, renderSvgFrame } from 'graphic-logic';

const points = [new Point(0, 0), new Point(100, 0), new Point(100, 100)];
const path = pointsToSvgPath(points, { closed: true });
const svg = renderSvgFrame(points, { padding: 10 });
```

## 注意事项

1. 源门的输入数量必须与 `evaluate()` 传入的数组长度一致。
2. 非源门的输入必须全部连接，否则 `validate()` 抛错。
3. `toTruthTable()` 会修改逻辑门内部输入状态，求值后如需保留原状态请自行备份。
4. 默认最多 16 个外部输入，避免真值表规模指数增长。
5. 布尔表达式中的 `A[0]` 表示源门 `A` 的第 0 个输入。
