import { LogicGate } from '../LogicGate';

/** 电路连接 */
export interface CircuitConnection {
  /** 源门ID */
  from: string;
  /** 目标门ID */
  to: string;
  /** 源门输出索引，默认 0 */
  fromOutput?: number;
  /** 目标门输入索引，默认 0 */
  toInput?: number;
}

/** 真值表行 */
export interface TruthTableRow {
  /** 各源门的输入值 */
  inputs: Record<string, boolean[]>;
  /** 各门的输出值 */
  outputs: Record<string, boolean>;
}

/** 真值表配置 */
export interface TruthTableOptions {
  /** 外部输入数量上限，默认 16 */
  maxInputs?: number;
}

const DEFAULT_MAX_INPUTS = 16;

/**
 * 逻辑电路
 * 管理多个 LogicGate 之间的连接，支持拓扑求值、真值表与布尔表达式导出。
 *
 * 约定：没有输入连接的门是“源门”，它的输入由外部提供；
 * 其余门的每个输入都必须被连接。
 */
export class LogicCircuit {
  /** 门集合，保持插入顺序 */
  private gates: Map<string, LogicGate> = new Map();

  /** 连接集合 */
  private connections: CircuitConnection[] = [];

  /**
   * 添加逻辑门
   * @param id 门ID
   * @param gate 逻辑门实例
   * @returns 当前电路，便于链式调用
   */
  public addGate(id: string, gate: LogicGate): this {
    if (!id) {
      throw new Error('Gate id must not be empty');
    }
    if (this.gates.has(id)) {
      throw new Error(`Duplicate gate id "${id}"`);
    }
    this.gates.set(id, gate);
    return this;
  }

  /**
   * 移除逻辑门及其相关连接
   * @param id 门ID
   * @returns 是否移除了门
   */
  public removeGate(id: string): boolean {
    if (!this.gates.delete(id)) {
      return false;
    }
    this.connections = this.connections.filter(
      (connection) => connection.from !== id && connection.to !== id,
    );
    return true;
  }

  /**
   * 获取逻辑门
   * @param id 门ID
   * @returns 逻辑门或 undefined
   */
  public getGate(id: string): LogicGate | undefined {
    return this.gates.get(id);
  }

  /**
   * 获取所有门ID
   * @returns 门ID数组
   */
  public getGateIds(): string[] {
    return [...this.gates.keys()];
  }

  /**
   * 获取所有连接（副本）
   * @returns 连接数组
   */
  public getConnections(): CircuitConnection[] {
    return this.connections.map((connection) => ({ ...connection }));
  }

  /**
   * 连接两个逻辑门
   * @param from 源门ID
   * @param to 目标门ID
   * @param fromOutput 源门输出索引，默认 0
   * @param toInput 目标门输入索引，默认 0
   * @returns 当前电路，便于链式调用
   */
  public connect(from: string, to: string, fromOutput: number = 0, toInput: number = 0): this {
    const source = this.gates.get(from);
    const target = this.gates.get(to);

    if (!source) {
      throw new Error(`Gate "${from}" not found`);
    }
    if (!target) {
      throw new Error(`Gate "${to}" not found`);
    }
    if (!Number.isInteger(fromOutput) || fromOutput < 0 || fromOutput >= source.outputs.length) {
      throw new Error(`Output index ${fromOutput} out of bounds for gate "${from}"`);
    }
    if (!Number.isInteger(toInput) || toInput < 0 || toInput >= target.inputs.length) {
      throw new Error(`Input index ${toInput} out of bounds for gate "${to}"`);
    }

    const duplicate = this.connections.some(
      (connection) => connection.to === to && (connection.toInput ?? 0) === toInput,
    );
    if (duplicate) {
      throw new Error(`Input ${toInput} of gate "${to}" is already connected`);
    }

    this.connections.push({ from, to, fromOutput, toInput });
    return this;
  }

  /**
   * 断开连接
   * @param from 源门ID
   * @param to 目标门ID
   * @param fromOutput 源门输出索引，未提供时忽略该条件
   * @param toInput 目标门输入索引，未提供时忽略该条件
   * @returns 是否移除了连接
   */
  public disconnect(from: string, to: string, fromOutput?: number, toInput?: number): boolean {
    const index = this.connections.findIndex((connection) => {
      if (connection.from !== from || connection.to !== to) {
        return false;
      }
      if (fromOutput !== undefined && (connection.fromOutput ?? 0) !== fromOutput) {
        return false;
      }
      if (toInput !== undefined && (connection.toInput ?? 0) !== toInput) {
        return false;
      }
      return true;
    });

    if (index === -1) {
      return false;
    }

    this.connections.splice(index, 1);
    return true;
  }

  /**
   * 校验电路
   * 检查环路与未连接输入，不合法时抛出错误。
   */
  public validate(): void {
    this.computeTopologicalOrder();
    this.assertInputsConnected();
  }

  /**
   * 获取拓扑排序后的门ID
   * @returns 门ID数组
   */
  public getTopologicalOrder(): string[] {
    return this.computeTopologicalOrder();
  }

  /**
   * 求值电路
   * @param inputs 源门的外部输入，键为门ID
   * @returns 各门的输出值
   */
  public evaluate(inputs: Record<string, boolean[]>): Record<string, boolean> {
    this.validate();
    return this.evaluateValidated(inputs, this.computeTopologicalOrder(), this.buildIncomingMap());
  }

  /**
   * 生成真值表
   * @param options 真值表配置
   * @returns 真值表行
   */
  public toTruthTable(options: TruthTableOptions = {}): TruthTableRow[] {
    this.validate();

    const sourceGates = this.getSourceGates();
    const slots: Array<{ gateId: string; inputIndex: number }> = [];

    for (const gateId of sourceGates) {
      const gate = this.gates.get(gateId);
      if (!gate) {
        continue;
      }
      for (let inputIndex = 0; inputIndex < gate.inputs.length; inputIndex++) {
        slots.push({ gateId, inputIndex });
      }
    }

    const maxInputs = Math.max(0, Math.floor(options.maxInputs ?? DEFAULT_MAX_INPUTS));
    if (slots.length > maxInputs) {
      throw new RangeError(
        `Truth table has ${slots.length} inputs, which exceeds the limit of ${maxInputs}`,
      );
    }
    if (slots.length === 0) {
      return [];
    }

    const order = this.computeTopologicalOrder();
    const incomingByGate = this.buildIncomingMap();
    const rows: TruthTableRow[] = [];
    const total = 2 ** slots.length;

    for (let combination = 0; combination < total; combination++) {
      const inputs: Record<string, boolean[]> = {};
      for (const gateId of sourceGates) {
        inputs[gateId] = [];
      }

      for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
        const slot = slots[slotIndex];
        if (!slot) {
          continue;
        }
        const divisor = 2 ** (slots.length - 1 - slotIndex);
        const value = Math.floor(combination / divisor) % 2 === 1;
        const values = inputs[slot.gateId];
        if (values) {
          values[slot.inputIndex] = value;
        }
      }

      rows.push({
        inputs: cloneInputRecord(inputs),
        outputs: this.evaluateValidated(inputs, order, incomingByGate),
      });
    }

    return rows;
  }

  /**
   * 生成指定门输出的布尔表达式
   * @param outputGateId 输出门ID
   * @returns 布尔表达式
   */
  public toBooleanExpression(outputGateId: string): string {
    if (!this.gates.has(outputGateId)) {
      throw new Error(`Gate "${outputGateId}" not found`);
    }

    this.validate();
    return this.buildExpression(outputGateId, new Map<string, string>(), new Set<string>());
  }

  /**
   * 求值已通过校验的电路
   * @param inputs 源门的外部输入
   * @param order 拓扑排序
   * @param incomingByGate 按目标门分组的连接
   * @returns 各门的输出值
   */
  private evaluateValidated(
    inputs: Record<string, boolean[]>,
    order: string[],
    incomingByGate: Map<string, CircuitConnection[]>,
  ): Record<string, boolean> {
    for (const gateId of order) {
      const gate = this.gates.get(gateId);
      if (!gate) {
        continue;
      }

      const incoming = incomingByGate.get(gateId) ?? [];
      if (incoming.length === 0) {
        const values = inputs[gateId];
        if (!values) {
          throw new Error(`Missing input values for source gate "${gateId}"`);
        }
        if (values.length !== gate.inputs.length) {
          throw new Error(
            `Source gate "${gateId}" expects ${gate.inputs.length} inputs, got ${values.length}`,
          );
        }

        for (let inputIndex = 0; inputIndex < values.length; inputIndex++) {
          const value = values[inputIndex];
          if (value !== undefined) {
            gate.setInput(inputIndex, value);
          }
        }
      }

      for (const connection of incoming) {
        const source = this.gates.get(connection.from);
        if (!source) {
          continue;
        }
        gate.setInput(connection.toInput ?? 0, source.getOutput(connection.fromOutput ?? 0));
      }
    }

    const outputs: Record<string, boolean> = {};
    this.gates.forEach((gate, gateId) => {
      outputs[gateId] = gate.getOutput();
    });
    return outputs;
  }

  /**
   * 构建按目标门分组的连接表
   * @returns 连接表
   */
  private buildIncomingMap(): Map<string, CircuitConnection[]> {
    const incomingByGate = new Map<string, CircuitConnection[]>();

    for (const connection of this.connections) {
      const list = incomingByGate.get(connection.to);
      if (list) {
        list.push(connection);
      } else {
        incomingByGate.set(connection.to, [connection]);
      }
    }

    return incomingByGate;
  }

  /**
   * 获取没有输入连接的源门
   * @returns 源门ID数组
   */
  private getSourceGates(): string[] {
    const connectedTargets = new Set(this.connections.map((connection) => connection.to));
    return this.getGateIds().filter((gateId) => !connectedTargets.has(gateId));
  }

  /**
   * 检查每个非源门的输入是否全部连接
   */
  private assertInputsConnected(): void {
    const incomingByGate = this.buildIncomingMap();

    this.gates.forEach((gate, gateId) => {
      const incoming = incomingByGate.get(gateId);
      if (!incoming || incoming.length === 0) {
        return;
      }

      const connectedInputs = new Set(incoming.map((connection) => connection.toInput ?? 0));
      for (let inputIndex = 0; inputIndex < gate.inputs.length; inputIndex++) {
        if (!connectedInputs.has(inputIndex)) {
          throw new Error(`Input ${inputIndex} of gate "${gateId}" is not connected`);
        }
      }
    });
  }

  /**
   * 计算拓扑排序
   * @returns 门ID数组
   */
  private computeTopologicalOrder(): string[] {
    const indegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    this.gates.forEach((_gate, gateId) => {
      indegree.set(gateId, 0);
      adjacency.set(gateId, []);
    });

    for (const connection of this.connections) {
      if (!indegree.has(connection.from) || !indegree.has(connection.to)) {
        continue;
      }
      adjacency.get(connection.from)?.push(connection.to);
      indegree.set(connection.to, (indegree.get(connection.to) ?? 0) + 1);
    }

    const queue: string[] = [];
    indegree.forEach((value, gateId) => {
      if (value === 0) {
        queue.push(gateId);
      }
    });

    const order: string[] = [];
    for (let index = 0; index < queue.length; index++) {
      const gateId = queue[index];
      if (!gateId) {
        continue;
      }

      order.push(gateId);

      for (const neighbor of adjacency.get(gateId) ?? []) {
        const nextIndegree = (indegree.get(neighbor) ?? 0) - 1;
        indegree.set(neighbor, nextIndegree);
        if (nextIndegree === 0) {
          queue.push(neighbor);
        }
      }
    }

    if (order.length !== this.gates.size) {
      throw new Error('Logic circuit contains a cycle');
    }

    return order;
  }

  /**
   * 递归构建布尔表达式
   * @param gateId 门ID
   * @param cache 已计算的表达式
   * @param visiting 递归路径，用于防御循环
   * @returns 布尔表达式
   */
  private buildExpression(
    gateId: string,
    cache: Map<string, string>,
    visiting: Set<string>,
  ): string {
    const cached = cache.get(gateId);
    if (cached !== undefined) {
      return cached;
    }
    if (visiting.has(gateId)) {
      throw new Error('Logic circuit contains a cycle');
    }

    const gate = this.gates.get(gateId);
    if (!gate) {
      throw new Error(`Gate "${gateId}" not found`);
    }

    visiting.add(gateId);

    const inputExpressions: string[] = [];
    for (let inputIndex = 0; inputIndex < gate.inputs.length; inputIndex++) {
      const connection = this.connections.find(
        (item) => item.to === gateId && (item.toInput ?? 0) === inputIndex,
      );
      if (connection) {
        inputExpressions.push(this.buildExpression(connection.from, cache, visiting));
      } else {
        inputExpressions.push(`${gateId}[${inputIndex}]`);
      }
    }

    const firstInput = inputExpressions[0] ?? '';

    let expression: string;
    switch (gate.type) {
      case 'AND':
        expression =
          inputExpressions.length === 1 ? firstInput : `(${inputExpressions.join(' & ')})`;
        break;
      case 'OR':
        expression =
          inputExpressions.length === 1 ? firstInput : `(${inputExpressions.join(' | ')})`;
        break;
      case 'NOT':
        expression = `!(${firstInput})`;
        break;
      case 'NAND':
        expression =
          inputExpressions.length === 1 ? `!(${firstInput})` : `!(${inputExpressions.join(' & ')})`;
        break;
      case 'NOR':
        expression =
          inputExpressions.length === 1 ? `!(${firstInput})` : `!(${inputExpressions.join(' | ')})`;
        break;
      case 'XOR':
        expression = `(${inputExpressions.join(' ^ ')})`;
        break;
      case 'XNOR':
        expression = `!(${inputExpressions.join(' ^ ')})`;
        break;
      default:
        throw new Error(`Unknown gate type: ${gate.type}`);
    }

    visiting.delete(gateId);
    cache.set(gateId, expression);
    return expression;
  }
}

/**
 * 复制输入记录
 * @param inputs 输入记录
 * @returns 复制后的记录
 */
function cloneInputRecord(inputs: Record<string, boolean[]>): Record<string, boolean[]> {
  const result: Record<string, boolean[]> = {};
  for (const gateId of Object.keys(inputs)) {
    result[gateId] = [...(inputs[gateId] ?? [])];
  }
  return result;
}
