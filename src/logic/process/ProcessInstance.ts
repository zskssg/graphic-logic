import {
  ProcessInstanceInterface,
  ProcessDefinitionInterface,
  ProcessHistoryItem,
  ProcessNodeInterface,
} from './interfaces';

/**
 * 并行节点的最小结构
 */
interface ParallelNodeLike {
  mergeNodeId?: unknown;
}

/**
 * ForEach 继续节点的最小结构
 */
interface ForEachContinueNodeLike {
  forEachNodeId?: unknown;
}

/**
 * ForEach 节点的最小结构
 */
interface ForEachNodeLike {
  incrementIndex?: (context: any) => void;
}

/**
 * 并行合并等待信息
 */
interface PendingJoin {
  expected: number;
  arrived: number;
}

/**
 * 流程实例类
 */
export class ProcessInstance implements ProcessInstanceInterface {
  /**
   * 当前节点ID
   */
  public currentNodeId: string | null = null;

  /**
   * 流程状态
   */
  public status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' = 'pending';

  /**
   * 流程历史记录
   */
  private history: ProcessHistoryItem[] = [];

  /**
   * 是否已取消
   */
  private cancelled: boolean = false;

  /**
   * 等待合并的并行分支
   */
  private pendingJoins: Map<string, PendingJoin> = new Map();

  /**
   * 正在执行的节点及其执行计数
   */
  private activeNodes: Map<ProcessNodeInterface, number> = new Map();

  /**
   * 已记录过错误历史的异常，避免递归链路重复记录
   */
  private recordedErrors: WeakSet<object> = new WeakSet();

  /**
   * 构造函数
   * @param id 实例ID
   * @param definition 流程定义
   * @param context 初始上下文
   */
  constructor(
    public id: string,
    public definition: ProcessDefinitionInterface,
    public context: any = {},
  ) {}

  /**
   * 执行流程
   * @returns 执行结果
   */
  public async execute(): Promise<any> {
    if (this.cancelled) {
      this.status = 'cancelled';
      return this.context;
    }

    // 同一实例重复执行时重置循环节点状态
    this.resetLoopNodes();

    try {
      this.status = 'running';
      this.currentNodeId = this.definition.startNodeId;

      await this.executeNode(this.currentNodeId);

      return this.context;
    } catch (error) {
      if (this.cancelled) {
        this.status = 'cancelled';
        return this.context;
      }

      this.status = 'failed';
      this.recordError(this.currentNodeId || '', error);
      throw error;
    }
  }

  /**
   * 执行节点
   * @param nodeId 节点ID
   * @returns 执行结果
   */
  private async executeNode(nodeId: string): Promise<void> {
    if (this.cancelled) {
      this.status = 'cancelled';
      return;
    }

    const node = this.definition.getNode(nodeId);
    if (!node) {
      throw new Error(`Node "${nodeId}" not found`);
    }

    // 并行分支到达合并节点时，非最后到达的分支在此结束
    const pendingJoin = this.pendingJoins.get(nodeId);
    if (pendingJoin) {
      pendingJoin.arrived += 1;
      if (pendingJoin.arrived < pendingJoin.expected) {
        return;
      }
      this.pendingJoins.delete(nodeId);
    }

    this.addHistory(nodeId, 'enter');
    this.enterNode(node);

    try {
      // 执行节点
      const result = await node.execute(this.context);

      if (this.cancelled) {
        this.status = 'cancelled';
        this.addHistory(nodeId, 'exit', { result, cancelled: true });
        return;
      }

      this.addHistory(nodeId, 'exit', { result });

      // 推进 ForEach 迭代索引（按流程上下文隔离）
      if (node.type === 'task') {
        this.advanceForEach(node);
      }

      // 获取下一个节点ID
      const nextNodeId = node.getNextNodeId(this.context, result);

      if (nextNodeId === null) {
        // 流程结束
        this.status = 'completed';
        this.currentNodeId = null;
        return;
      }

      if (Array.isArray(nextNodeId)) {
        // 并行执行多个分支，并在合并节点等待全部到达
        await this.executeParallel(node, nextNodeId);
      } else {
        // 串行执行下一个节点
        this.currentNodeId = nextNodeId;
        await this.executeNode(nextNodeId);
      }
    } catch (error) {
      if (this.cancelled) {
        this.status = 'cancelled';
        return;
      }

      this.recordError(nodeId, error);
      throw error;
    } finally {
      this.exitNode(node);
    }
  }

  /**
   * 并行执行分支，并在合并节点只执行一次后续流程
   * @param node 并行节点
   * @param branches 分支节点ID
   */
  private async executeParallel(node: ProcessNodeInterface, branches: string[]): Promise<void> {
    if (branches.length === 0) {
      return;
    }

    const rawMergeNodeId = (node as ParallelNodeLike).mergeNodeId;
    const mergeNodeId = typeof rawMergeNodeId === 'string' ? rawMergeNodeId : undefined;

    if (mergeNodeId) {
      if (this.pendingJoins.has(mergeNodeId)) {
        throw new Error(`Parallel join "${mergeNodeId}" is already pending`);
      }
      this.pendingJoins.set(mergeNodeId, { expected: branches.length, arrived: 0 });
    }

    try {
      await Promise.all(branches.map((branchId) => this.executeNode(branchId)));
    } catch (error) {
      if (mergeNodeId) {
        this.pendingJoins.delete(mergeNodeId);
      }
      throw error;
    }

    if (this.cancelled) {
      if (mergeNodeId) {
        this.pendingJoins.delete(mergeNodeId);
      }
      return;
    }

    if (mergeNodeId && this.pendingJoins.has(mergeNodeId)) {
      this.pendingJoins.delete(mergeNodeId);
      throw new Error(`Parallel branches did not all reach merge node "${mergeNodeId}"`);
    }
  }

  /**
   * 推进 ForEach 节点的迭代索引
   * @param node 当前节点
   */
  private advanceForEach(node: ProcessNodeInterface): void {
    const forEachNodeId = (node as ForEachContinueNodeLike).forEachNodeId;
    if (typeof forEachNodeId !== 'string') {
      return;
    }

    const forEachNode = this.definition.getNode(forEachNodeId) as ForEachNodeLike | undefined;
    forEachNode?.incrementIndex?.(this.context);
  }

  /**
   * 重置循环节点的迭代状态
   */
  private resetLoopNodes(): void {
    this.definition.nodes.forEach((node) => {
      const resetIndex = (node as { resetIndex?: (context: any) => void }).resetIndex;
      if (typeof resetIndex === 'function') {
        resetIndex.call(node, this.context);
      }
    });
  }

  /**
   * 记录节点开始执行
   * @param node 节点
   */
  private enterNode(node: ProcessNodeInterface): void {
    this.activeNodes.set(node, (this.activeNodes.get(node) || 0) + 1);
  }

  /**
   * 记录节点结束执行
   * @param node 节点
   */
  private exitNode(node: ProcessNodeInterface): void {
    const count = (this.activeNodes.get(node) || 0) - 1;
    if (count > 0) {
      this.activeNodes.set(node, count);
    } else {
      this.activeNodes.delete(node);
    }
  }

  /**
   * 取消流程
   */
  public cancel(): void {
    this.cancelled = true;
    this.status = 'cancelled';

    // 通知所有正在执行的节点中断（如定时器）
    this.activeNodes.forEach((_count, node) => {
      node.cancel?.(this.context);
    });
  }

  /**
   * 获取流程历史
   * @returns 历史记录
   */
  public getHistory(): ProcessHistoryItem[] {
    return [...this.history];
  }

  /**
   * 记录节点错误（同一异常只记录一次）
   * @param nodeId 节点ID
   * @param error 异常
   */
  private recordError(nodeId: string, error: unknown): void {
    const errorKey = error !== null && typeof error === 'object' ? error : null;

    if (errorKey && this.recordedErrors.has(errorKey)) {
      return;
    }
    if (errorKey) {
      this.recordedErrors.add(errorKey);
    }

    this.addHistory(nodeId, 'error', { error: error instanceof Error ? error.message : error });
  }

  /**
   * 添加历史记录
   * @param nodeId 节点ID
   * @param event 事件类型
   * @param data 数据
   */
  private addHistory(nodeId: string, event: 'enter' | 'exit' | 'error', data?: any): void {
    const node = this.definition.getNode(nodeId);
    this.history.push({
      timestamp: Date.now(),
      nodeId,
      nodeName: node?.name || nodeId,
      event,
      data,
    });
  }
}
