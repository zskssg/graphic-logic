import { BaseStateMachine } from './BaseStateMachine';
import { escapeMermaidLabel, quoteDot } from '../export-utils';

/**
 * 将状态机导出为 Mermaid 状态图
 * @param machine 状态机
 * @returns Mermaid 文本
 */
export function stateMachineToMermaid(machine: BaseStateMachine): string {
  const lines: string[] = ['stateDiagram-v2'];
  const stateIds = new Map<string, string>();
  let nextStateIndex = 0;

  const getStateId = (name: string): string => {
    const existing = stateIds.get(name);
    if (existing) {
      return existing;
    }

    const id = `s${nextStateIndex}`;
    nextStateIndex += 1;
    stateIds.set(name, id);
    lines.push(`state "${escapeMermaidLabel(name)}" as ${id}`);
    return id;
  };

  for (const stateName of machine.getStates()) {
    getStateId(stateName);
  }

  for (const transition of machine.getAllTransitions()) {
    const fromId = getStateId(transition.from);
    const toId = getStateId(transition.to);
    const label = transition.label ? escapeMermaidLabel(transition.label) : '';
    lines.push(label ? `${fromId} --> ${toId}: ${label}` : `${fromId} --> ${toId}`);
  }

  return lines.join('\n');
}

/**
 * 将状态机导出为 DOT 图
 * @param machine 状态机
 * @returns DOT 文本
 */
export function stateMachineToDot(machine: BaseStateMachine): string {
  const lines: string[] = ['digraph StateMachine {', '  rankdir=LR;', '  node [shape=circle];'];
  const stateNames = new Set<string>(machine.getStates());
  const transitions = machine.getAllTransitions();

  for (const transition of transitions) {
    stateNames.add(transition.from);
    stateNames.add(transition.to);
  }

  for (const stateName of stateNames) {
    lines.push(`  ${quoteDot(stateName)};`);
  }

  for (const transition of transitions) {
    const label = transition.label ? ` [label=${quoteDot(transition.label)}]` : '';
    lines.push(`  ${quoteDot(transition.from)} -> ${quoteDot(transition.to)}${label};`);
  }

  lines.push('}');
  return lines.join('\n');
}
