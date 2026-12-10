/**
 * 组合节点实现
 */

import { BehaviorNodeInterface, BehaviorNodeStatus } from './interfaces';
import { CompositeNode } from './nodes';

/**
 * 序列节点
 * 按顺序执行所有子节点，直到一个失败，然后返回失败
 * 如果所有子节点都成功，则返回成功
 */
export class SequenceNode extends CompositeNode {
  /** 正在运行的子节点索引 */
  private runningIndex: number = 0;

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   */
  constructor(id: string, name: string = 'Sequence') {
    super(id, name);
  }

  /**
   * 执行节点
   * @param context 行为树上下文
   * @returns 执行状态
   */
  public override execute(context: any): BehaviorNodeStatus {
    if (this.runningIndex >= this.children.length) {
      this.runningIndex = 0;
    }

    for (let index = this.runningIndex; index < this.children.length; index++) {
      const child = this.children[index]!;
      const status = child.execute(context);

      if (status === BehaviorNodeStatus.RUNNING) {
        this.runningIndex = index;
        this.setStatus(BehaviorNodeStatus.RUNNING);
        return BehaviorNodeStatus.RUNNING;
      }

      if (status === BehaviorNodeStatus.FAILURE) {
        this.runningIndex = 0;
        this.setStatus(BehaviorNodeStatus.FAILURE);
        return BehaviorNodeStatus.FAILURE;
      }

      if (status === BehaviorNodeStatus.ERROR) {
        this.runningIndex = 0;
        this.setStatus(BehaviorNodeStatus.ERROR);
        return BehaviorNodeStatus.ERROR;
      }
    }

    this.runningIndex = 0;
    this.setStatus(BehaviorNodeStatus.SUCCESS);
    return BehaviorNodeStatus.SUCCESS;
  }

  /**
   * 移除子节点时同步调整运行索引
   * @param child 要移除的子节点
   */
  public override removeChild(child: BehaviorNodeInterface): void {
    const index = this.children.indexOf(child);
    if (index !== -1 && index < this.runningIndex) {
      this.runningIndex--;
    }
    super.removeChild(child);
  }

  /**
   * 清空子节点时重置运行索引
   */
  public override clearChildren(): void {
    super.clearChildren();
    this.runningIndex = 0;
  }

  /**
   * 重置节点状态
   */
  public override reset(): void {
    super.reset();
    this.runningIndex = 0;
  }
}

/**
 * 选择节点
 * 按顺序执行子节点，直到一个成功，然后返回成功
 * 如果所有子节点都失败，则返回失败
 */
export class SelectorNode extends CompositeNode {
  /** 正在运行的子节点索引 */
  private runningIndex: number = 0;

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   */
  constructor(id: string, name: string = 'Selector') {
    super(id, name);
  }

  /**
   * 执行节点
   * @param context 行为树上下文
   * @returns 执行状态
   */
  public override execute(context: any): BehaviorNodeStatus {
    if (this.runningIndex >= this.children.length) {
      this.runningIndex = 0;
    }

    for (let index = this.runningIndex; index < this.children.length; index++) {
      const child = this.children[index]!;
      const status = child.execute(context);

      if (status === BehaviorNodeStatus.SUCCESS) {
        this.runningIndex = 0;
        this.setStatus(BehaviorNodeStatus.SUCCESS);
        return BehaviorNodeStatus.SUCCESS;
      }

      if (status === BehaviorNodeStatus.RUNNING) {
        this.runningIndex = index;
        this.setStatus(BehaviorNodeStatus.RUNNING);
        return BehaviorNodeStatus.RUNNING;
      }

      if (status === BehaviorNodeStatus.ERROR) {
        this.runningIndex = 0;
        this.setStatus(BehaviorNodeStatus.ERROR);
        return BehaviorNodeStatus.ERROR;
      }
    }

    this.runningIndex = 0;
    this.setStatus(BehaviorNodeStatus.FAILURE);
    return BehaviorNodeStatus.FAILURE;
  }

  /**
   * 移除子节点时同步调整运行索引
   * @param child 要移除的子节点
   */
  public override removeChild(child: BehaviorNodeInterface): void {
    const index = this.children.indexOf(child);
    if (index !== -1 && index < this.runningIndex) {
      this.runningIndex--;
    }
    super.removeChild(child);
  }

  /**
   * 清空子节点时重置运行索引
   */
  public override clearChildren(): void {
    super.clearChildren();
    this.runningIndex = 0;
  }

  /**
   * 重置节点状态
   */
  public override reset(): void {
    super.reset();
    this.runningIndex = 0;
  }
}

/**
 * 并行节点
 * 同时执行所有子节点，根据策略返回结果
 */
export class BehaviorParallelNode extends CompositeNode {
  /** 成功阈值 */
  private successThreshold: number;
  /** 失败阈值（未指定时表示全部子节点失败） */
  private failureThreshold: number | undefined;

  /**
   * 构造函数
   * @param id 节点ID
   * @param successThreshold 成功阈值（默认：子节点数量）
   * @param failureThreshold 失败阈值（默认：全部子节点失败）
   * @param name 节点名称
   */
  constructor(
    id: string,
    successThreshold?: number,
    failureThreshold?: number,
    name: string = 'Parallel',
  ) {
    super(id, name);
    this.successThreshold = successThreshold !== undefined ? successThreshold : -1;
    this.failureThreshold = failureThreshold;
  }

  /**
   * 执行节点
   * @param context 行为树上下文
   * @returns 执行状态
   */
  public override execute(context: any): BehaviorNodeStatus {
    let successCount = 0;
    let failureCount = 0;
    let runningCount = 0;

    for (const child of this.children) {
      const status = child.execute(context);

      switch (status) {
        case BehaviorNodeStatus.SUCCESS:
          successCount++;
          break;

        case BehaviorNodeStatus.FAILURE:
          failureCount++;
          break;

        case BehaviorNodeStatus.RUNNING:
          runningCount++;
          break;

        case BehaviorNodeStatus.ERROR:
          this.setStatus(BehaviorNodeStatus.ERROR);
          return BehaviorNodeStatus.ERROR;
      }
    }

    // 检查成功条件
    const actualSuccessThreshold =
      this.successThreshold === -1 ? this.children.length : this.successThreshold;
    if (successCount >= actualSuccessThreshold) {
      this.setStatus(BehaviorNodeStatus.SUCCESS);
      return BehaviorNodeStatus.SUCCESS;
    }

    // 检查失败条件（未设置时要求全部子节点失败）
    const actualFailureThreshold =
      this.failureThreshold === undefined ? this.children.length : this.failureThreshold;
    if (failureCount >= actualFailureThreshold) {
      this.setStatus(BehaviorNodeStatus.FAILURE);
      return BehaviorNodeStatus.FAILURE;
    }

    // 如果有节点正在运行，则返回RUNNING
    if (runningCount > 0) {
      this.setStatus(BehaviorNodeStatus.RUNNING);
      return BehaviorNodeStatus.RUNNING;
    }

    // 如果所有节点都执行完毕但未满足成功条件，返回失败
    this.setStatus(BehaviorNodeStatus.FAILURE);
    return BehaviorNodeStatus.FAILURE;
  }
}

/**
 * 随机选择节点
 * 随机选择一个子节点执行
 */
export class RandomNode extends CompositeNode {
  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   */
  constructor(id: string, name: string = 'Random') {
    super(id, name);
  }

  /**
   * 执行节点
   * @param context 行为树上下文
   * @returns 执行状态
   */
  public override execute(context: any): BehaviorNodeStatus {
    if (this.children.length === 0) {
      this.setStatus(BehaviorNodeStatus.FAILURE);
      return BehaviorNodeStatus.FAILURE;
    }

    // 随机选择一个子节点
    const randomIndex = Math.floor(Math.random() * this.children.length);
    const selectedChild = this.children[randomIndex];

    if (!selectedChild) {
      this.setStatus(BehaviorNodeStatus.FAILURE);
      return BehaviorNodeStatus.FAILURE;
    }

    const status = selectedChild.execute(context);
    this.setStatus(status);
    return status;
  }
}
