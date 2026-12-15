import { BehaviorNodeInterface, BehaviorTreeInterface } from './interfaces';
import { escapeMermaidLabel, quoteDot } from '../export-utils';

/**
 * 获取组合节点的子节点
 * @param node 行为树节点
 * @returns 子节点数组，非组合节点返回空数组
 */
function getCompositeChildren(node: BehaviorNodeInterface): BehaviorNodeInterface[] {
  const candidate = node as BehaviorNodeInterface & { getChildren?: unknown };
  if (typeof candidate.getChildren !== 'function') {
    return [];
  }
  return (candidate.getChildren as () => BehaviorNodeInterface[])();
}

/**
 * 获取装饰节点的子节点
 * @param node 行为树节点
 * @returns 子节点，非装饰节点返回 null
 */
function getDecoratorChild(node: BehaviorNodeInterface): BehaviorNodeInterface | null {
  const candidate = node as BehaviorNodeInterface & { getChild?: unknown };
  if (typeof candidate.getChild !== 'function') {
    return null;
  }
  return (candidate.getChild as () => BehaviorNodeInterface | null)();
}

/**
 * 生成 Mermaid 节点声明
 * @param id 节点ID
 * @param node 行为树节点
 * @returns Mermaid 节点声明
 */
function declareMermaidNode(id: string, node: BehaviorNodeInterface): string {
  const label = `${escapeMermaidLabel(node.name)}<br/>(${escapeMermaidLabel(node.type)})`;

  switch (node.type) {
    case 'composite':
      return `${id}[["${label}"]]`;
    case 'decorator':
      return `${id}{{"${label}"}}`;
    case 'leaf':
      return `${id}(["${label}"])`;
    default:
      return `${id}["${label}"]`;
  }
}

/**
 * 获取 DOT 节点形状
 * @param node 行为树节点
 * @returns DOT 形状名称
 */
function getDotShape(node: BehaviorNodeInterface): string {
  switch (node.type) {
    case 'composite':
      return 'box';
    case 'decorator':
      return 'hexagon';
    case 'leaf':
      return 'ellipse';
    default:
      return 'box';
  }
}

/**
 * 将行为树导出为 Mermaid 流程图
 * @param tree 行为树
 * @returns Mermaid 文本
 */
export function behaviorTreeToMermaid(tree: BehaviorTreeInterface): string {
  const lines: string[] = ['flowchart TD'];
  const nodeIds = new Map<BehaviorNodeInterface, string>();
  const visited = new Set<BehaviorNodeInterface>();
  let nextNodeIndex = 0;

  const visit = (node: BehaviorNodeInterface, parentId?: string): void => {
    let id = nodeIds.get(node);
    if (!id) {
      id = `n${nextNodeIndex}`;
      nextNodeIndex += 1;
      nodeIds.set(node, id);
      lines.push(declareMermaidNode(id, node));
    }

    if (parentId) {
      lines.push(`${parentId} --> ${id}`);
    }

    if (visited.has(node)) {
      return;
    }
    visited.add(node);

    for (const child of getCompositeChildren(node)) {
      visit(child, id);
    }

    const decoratorChild = getDecoratorChild(node);
    if (decoratorChild) {
      visit(decoratorChild, id);
    }
  };

  visit(tree.getRoot());
  return lines.join('\n');
}

/**
 * 将行为树导出为 DOT 图
 * @param tree 行为树
 * @returns DOT 文本
 */
export function behaviorTreeToDot(tree: BehaviorTreeInterface): string {
  const lines: string[] = ['digraph BehaviorTree {', '  rankdir=TB;'];
  const nodeIds = new Map<BehaviorNodeInterface, string>();
  const visited = new Set<BehaviorNodeInterface>();
  let nextNodeIndex = 0;

  const visit = (node: BehaviorNodeInterface, parentId?: string): void => {
    let id = nodeIds.get(node);
    if (!id) {
      id = `n${nextNodeIndex}`;
      nextNodeIndex += 1;
      nodeIds.set(node, id);
      lines.push(
        `  ${quoteDot(id)} [label=${quoteDot(`${node.name}\n(${node.type})`)}, ` +
          `shape=${getDotShape(node)}];`,
      );
    }

    if (parentId) {
      lines.push(`  ${quoteDot(parentId)} -> ${quoteDot(id)};`);
    }

    if (visited.has(node)) {
      return;
    }
    visited.add(node);

    for (const child of getCompositeChildren(node)) {
      visit(child, id);
    }

    const decoratorChild = getDecoratorChild(node);
    if (decoratorChild) {
      visit(decoratorChild, id);
    }
  };

  visit(tree.getRoot());
  lines.push('}');
  return lines.join('\n');
}
