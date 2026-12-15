import { BaseProcessNode } from './nodes';

/**
 * 循环节点类
 * 支持条件循环执行
 */
export class LoopNode extends BaseProcessNode {
  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param condition 循环条件函数
   * @param bodyNodeId 循环体节点ID
   * @param exitNodeId 退出节点ID
   */
  constructor(
    id: string,
    name: string,
    private condition: (context: any) => boolean,
    private bodyNodeId: string,
    private exitNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param _context 流程上下文（未使用）
   * @returns 执行结果
   */
  public execute(_context: any): any {
    // 循环节点本身不执行具体操作，
    // 循环逻辑在ProcessInstance中处理
    return { loop: 'evaluated' };
  }

  /**
   * 获取下一个节点ID
   * @param context 流程上下文
   * @param _result 执行结果（未使用）
   * @returns 下一个节点ID
   */
  public getNextNodeId(context: any, _result?: any): string {
    return this.condition(context) ? this.bodyNodeId : this.exitNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 循环体与退出节点ID
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.bodyNodeId, this.exitNodeId];
  }
}

/**
 * 循环继续节点类
 * 用于循环体结束后回到循环条件判断
 */
export class ContinueNode extends BaseProcessNode {
  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param loopNodeId 循环节点ID
   */
  constructor(
    id: string,
    name: string,
    private loopNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param _context 流程上下文（未使用）
   * @returns 执行结果
   */
  public execute(_context: any): any {
    return { continue: 'loop' };
  }

  /**
   * 获取下一个节点ID
   * @param _context 流程上下文（未使用）
   * @param _result 执行结果（未使用）
   * @returns 循环节点ID
   */
  public getNextNodeId(_context: any, _result?: any): string {
    return this.loopNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 循环节点ID
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.loopNodeId];
  }
}

/**
 * ForEach节点类
 * 支持集合遍历
 */
export class ForEachNode extends BaseProcessNode {
  /** 当前迭代索引（非对象上下文时使用） */
  private currentIndex: number = 0;
  /** 按流程上下文隔离的迭代索引 */
  private contextIndexes: WeakMap<object, number> = new WeakMap();

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param collectionKey 上下文中集合的键名
   * @param itemKey 上下文中当前项的键名
   * @param bodyNodeId 循环体节点ID
   * @param exitNodeId 退出节点ID
   */
  constructor(
    id: string,
    name: string,
    private collectionKey: string,
    private itemKey: string,
    private bodyNodeId: string,
    private exitNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param context 流程上下文
   * @returns 执行结果
   */
  public execute(context: any): any {
    const index = this.resolveIndex(context);
    const collection = context?.[this.collectionKey] || [];

    if (index < collection.length) {
      context[this.itemKey] = collection[index];
      context['forEachIndex'] = index;
      context['forEachTotal'] = collection.length;
    }

    return {
      forEach: 'evaluated',
      index,
      total: collection.length,
    };
  }

  /**
   * 获取下一个节点ID
   * @param context 流程上下文
   * @param _result 执行结果（未使用）
   * @returns 下一个节点ID
   */
  public getNextNodeId(context: any, _result?: any): string {
    const collection = context?.[this.collectionKey] || [];
    return this.resolveIndex(context) < collection.length ? this.bodyNodeId : this.exitNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 循环体与退出节点ID
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.bodyNodeId, this.exitNodeId];
  }

  /**
   * 递增迭代索引
   * @param context 流程上下文（传入时按实例隔离）
   */
  public incrementIndex(context?: any): void {
    this.storeIndex(context, this.resolveIndex(context) + 1);
  }

  /**
   * 重置迭代索引
   * @param context 流程上下文（传入时按实例隔离）
   */
  public resetIndex(context?: any): void {
    if (this.isObjectContext(context)) {
      this.contextIndexes.delete(context);
      return;
    }
    this.currentIndex = 0;
  }

  /**
   * 读取当前上下文对应的迭代索引
   * @param context 流程上下文
   * @returns 迭代索引
   */
  private resolveIndex(context: any): number {
    if (this.isObjectContext(context)) {
      return this.contextIndexes.get(context) ?? 0;
    }
    return this.currentIndex;
  }

  /**
   * 写入当前上下文对应的迭代索引
   * @param context 流程上下文
   * @param index 迭代索引
   */
  private storeIndex(context: any, index: number): void {
    if (this.isObjectContext(context)) {
      this.contextIndexes.set(context, index);
      return;
    }
    this.currentIndex = index;
  }

  /**
   * 判断上下文是否可作为 WeakMap 的键
   * @param context 流程上下文
   * @returns 是否为对象或函数
   */
  private isObjectContext(context: any): context is object {
    return (typeof context === 'object' && context !== null) || typeof context === 'function';
  }
}

/**
 * ForEach继续节点类
 * 用于ForEach循环体结束后继续下一次迭代
 */
export class ForEachContinueNode extends BaseProcessNode {
  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param forEachNodeId ForEach节点ID
   */
  constructor(
    id: string,
    name: string,
    private forEachNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param _context 流程上下文（未使用）
   * @returns 执行结果
   */
  public execute(_context: any): any {
    return { forEachContinue: true };
  }

  /**
   * 获取下一个节点ID
   * @param _context 流程上下文（未使用）
   * @param _result 执行结果（未使用）
   * @returns ForEach节点ID
   */
  public getNextNodeId(_context: any, _result?: any): string {
    return this.forEachNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns ForEach节点ID
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.forEachNodeId];
  }
}
