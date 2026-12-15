import { describe, it, expect } from 'vitest';
import { LogicGate } from '../../../src/logic/LogicGate';
import { LogicCircuit } from '../../../src/logic/circuit/LogicCircuit';

/**
 * 创建一个只接收外部输入的源门
 */
function createSourceGate(): LogicGate {
  return new LogicGate('AND', 1);
}

/**
 * 创建 A AND B 电路
 */
function createAndCircuit(): LogicCircuit {
  const circuit = new LogicCircuit();

  circuit.addGate('A', createSourceGate());
  circuit.addGate('B', createSourceGate());
  circuit.addGate('and', new LogicGate('AND', 2));
  circuit.connect('A', 'and', 0, 0);
  circuit.connect('B', 'and', 0, 1);

  return circuit;
}

describe('LogicCircuit', () => {
  describe('求值', () => {
    it('应按拓扑顺序传播输入', () => {
      const circuit = createAndCircuit();

      const outputs = circuit.evaluate({ A: [true], B: [true] });

      expect(outputs).toEqual({ A: true, B: true, and: true });
    });

    it('任一输入为 false 时 AND 门应输出 false', () => {
      const circuit = createAndCircuit();

      expect(circuit.evaluate({ A: [false], B: [true] })['and']).toBe(false);
      expect(circuit.evaluate({ A: [true], B: [false] })['and']).toBe(false);
    });

    it('应支持多级门链', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());
      circuit.addGate('not', new LogicGate('NOT'));
      circuit.connect('A', 'not');

      expect(circuit.evaluate({ A: [true] })['not']).toBe(false);
      expect(circuit.evaluate({ A: [false] })['not']).toBe(true);
    });

    it('拓扑排序应保证源门在目标门之前', () => {
      const circuit = createAndCircuit();
      const order = circuit.getTopologicalOrder();

      expect(order.indexOf('A')).toBeLessThan(order.indexOf('and'));
      expect(order.indexOf('B')).toBeLessThan(order.indexOf('and'));
    });

    it('缺少源门输入时应抛错', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.evaluate({ A: [true] })).toThrow(/Missing input values/);
    });

    it('源门输入数量不匹配时应抛错', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.evaluate({ A: [true, false], B: [true] })).toThrow(/expects 1 inputs/);
    });

    it('空电路应返回空输出', () => {
      const circuit = new LogicCircuit();

      expect(circuit.evaluate({})).toEqual({});
    });
  });

  describe('真值表', () => {
    it('应为两个输入生成四行真值表', () => {
      const circuit = createAndCircuit();
      const rows = circuit.toTruthTable();

      expect(rows).toHaveLength(4);
      expect(rows[0]?.inputs).toEqual({ A: [false], B: [false] });
      expect(rows[1]?.inputs).toEqual({ A: [false], B: [true] });
      expect(rows[2]?.inputs).toEqual({ A: [true], B: [false] });
      expect(rows[3]?.inputs).toEqual({ A: [true], B: [true] });
      expect(rows.map((row) => row.outputs['and'])).toEqual([false, false, false, true]);
    });

    it('超过输入上限时应抛出 RangeError', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.toTruthTable({ maxInputs: 1 })).toThrow(RangeError);
    });

    it('空电路应返回空真值表', () => {
      const circuit = new LogicCircuit();

      expect(circuit.toTruthTable()).toEqual([]);
    });
  });

  describe('布尔表达式', () => {
    it('应生成 AND 表达式', () => {
      const circuit = createAndCircuit();

      expect(circuit.toBooleanExpression('and')).toBe('(A[0] & B[0])');
    });

    it('应生成多级表达式', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());
      circuit.addGate('B', createSourceGate());
      circuit.addGate('and', new LogicGate('AND', 2));
      circuit.addGate('not', new LogicGate('NOT'));
      circuit.connect('A', 'and', 0, 0);
      circuit.connect('B', 'and', 0, 1);
      circuit.connect('and', 'not');

      expect(circuit.toBooleanExpression('not')).toBe('!((A[0] & B[0]))');
    });

    it('输出门不存在时应抛错', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.toBooleanExpression('missing')).toThrow(/not found/);
    });
  });

  describe('校验', () => {
    it('重复门 ID 应抛错', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());

      expect(() => circuit.addGate('A', createSourceGate())).toThrow(/Duplicate gate id/);
    });

    it('连接不存在的门应抛错', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());

      expect(() => circuit.connect('A', 'missing')).toThrow(/not found/);
    });

    it('越界索引应抛错', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.connect('A', 'and', 0, 2)).toThrow(/out of bounds/);
      expect(() => circuit.connect('A', 'and', 1, 0)).toThrow(/out of bounds/);
    });

    it('同一输入重复连接应抛错', () => {
      const circuit = createAndCircuit();

      expect(() => circuit.connect('B', 'and', 0, 0)).toThrow(/already connected/);
    });

    it('未连接的输入应被识别', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());
      circuit.addGate('and', new LogicGate('AND', 2));
      circuit.connect('A', 'and', 0, 0);

      expect(() => circuit.validate()).toThrow(/Input 1 .* is not connected/);
    });

    it('环路应被识别', () => {
      const circuit = new LogicCircuit();
      circuit.addGate('A', createSourceGate());
      circuit.addGate('B', new LogicGate('NOT'));
      circuit.connect('A', 'B');
      circuit.connect('B', 'A');

      expect(() => circuit.validate()).toThrow(/cycle/);
    });

    it('移除门时应同时移除相关连接', () => {
      const circuit = createAndCircuit();

      expect(circuit.removeGate('A')).toBe(true);
      expect(circuit.getConnections()).toEqual([
        { from: 'B', to: 'and', fromOutput: 0, toInput: 1 },
      ]);
      expect(circuit.removeGate('missing')).toBe(false);
    });

    it('应支持断开连接', () => {
      const circuit = createAndCircuit();

      expect(circuit.disconnect('A', 'and', 0, 0)).toBe(true);
      expect(circuit.getConnections()).toHaveLength(1);
      expect(circuit.disconnect('A', 'and', 0, 0)).toBe(false);
    });

    it('空门 ID 应抛错', () => {
      const circuit = new LogicCircuit();

      expect(() => circuit.addGate('', createSourceGate())).toThrow(/must not be empty/);
    });
  });
});
