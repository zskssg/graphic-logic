import { ProcessDefinitionInterface, ProcessNodeInterface } from './interfaces';
import { escapeMermaidLabel, quoteDot } from '../export-utils';

/**
 * 获取 Mermaid 节点形状
 * @param node 流程节点
 * @returns 形状标识
 */
function getMermaidShape(node: ProcessNodeInterface): 'stadium' | 'diamond' | 'subroutine' | 'box' {
  switch (node.type) {
    case 'start':
    case 'end':
      return 'stadium';
    case 'decision':
      return 'diamond';
    case 'parallel':
      return 'subroutine';
    default:
      return 'box';
  }
}

/**
 * 生成 Mermaid 节点声明
 * @param id 节点ID
 * @param label 节点标签
 * @param shape 节点形状
 * @returns Mermaid 节点声明
 */
function declareMermaidNode(
  id: string,
  label: string,
  shape: 'stadium' | 'diamond' | 'subroutine' | 'box',
): string {
  switch (shape) {
    case 'stadium':
      return `${id}(["${label}"])`;
    case 'diamond':
      return `${id}{"${label}"}`;
    case 'subroutine':
      return `${id}[["${label}"]]`;
    default:
      return `${id}["${label}"]`;
  }
}

/**
 * 获取 DOT 节点形状
 * @param node 流程节点
 * @returns DOT 形状名称
 */
function getDotShape(node: ProcessNodeInterface): string {
  switch (node.type) {
    case 'start':
    case 'end':
      return 'oval';
    case 'decision':
      return 'diamond';
    case 'parallel':
      return 'box3d';
    default:
      return 'box';
  }
}

/**
 * 将流程定义导出为 Mermaid 流程图
 * 决策节点没有静态后继，标签中会标记为“动态分支”。
 * @param definition 流程定义
 * @returns Mermaid 文本
 */
export function processToMermaid(definition: ProcessDefinitionInterface): string {
  const lines: string[] = ['flowchart TD'];
  const nodes = [...definition.nodes.values()];
  const nodeIds = new Map<string, string>();
  const missingIds = new Map<string, string>();
  let nextMissingIndex = 0;

  nodes.forEach((node, index) => {
    nodeIds.set(node.id, `n${index}`);
  });

  const getMissingId = (target: string): string => {
    const existing = missingIds.get(target);
    if (existing) {
      return existing;
    }

    const id = `missing_${nextMissingIndex}`;
    nextMissingIndex += 1;
    missingIds.set(target, id);
    lines.push(`${id}["${escapeMermaidLabel(target)}"]`);
    return id;
  };

  for (const node of nodes) {
    const id = nodeIds.get(node.id);
    if (!id) {
      continue;
    }

    const shape = getMermaidShape(node);
    const label =
      node.type === 'decision'
        ? `${escapeMermaidLabel(node.name)}<br/>(动态分支)`
        : escapeMermaidLabel(node.name);
    lines.push(declareMermaidNode(id, label, shape));
  }

  for (const node of nodes) {
    const sourceId = nodeIds.get(node.id);
    if (!sourceId) {
      continue;
    }

    const nextIds = node.getStaticNextNodeIds?.() ?? [];
    for (const target of nextIds) {
      const targetId = nodeIds.get(target) ?? getMissingId(target);
      lines.push(`${sourceId} --> ${targetId}`);
    }
  }

  return lines.join('\n');
}

/**
 * 将流程定义导出为 DOT 图
 * @param definition 流程定义
 * @returns DOT 文本
 */
export function processToDot(definition: ProcessDefinitionInterface): string {
  const lines: string[] = ['digraph Process {', '  rankdir=TB;', '  node [shape=box];'];
  const nodes = [...definition.nodes.values()];
  const missingNodes = new Set<string>();

  for (const node of nodes) {
    const label = node.type === 'decision' ? `${node.name}\n(动态分支)` : node.name;
    lines.push(`  ${quoteDot(node.id)} [label=${quoteDot(label)}, shape=${getDotShape(node)}];`);
  }

  for (const node of nodes) {
    const nextIds = node.getStaticNextNodeIds?.() ?? [];
    for (const target of nextIds) {
      if (!definition.nodes.has(target) && !missingNodes.has(target)) {
        missingNodes.add(target);
        lines.push(`  ${quoteDot(target)} [label=${quoteDot(target)}, shape=note];`);
      }
      lines.push(`  ${quoteDot(node.id)} -> ${quoteDot(target)};`);
    }
  }

  lines.push('}');
  return lines.join('\n');
}
