import { nextCronTime } from './cron';
import { BaseProcessNode } from './nodes';
import { isTestEnvironment } from './platform-adapter';

/**
 * 定时器节点类
 * 支持定时触发执行
 */
export class TimerNode extends BaseProcessNode {
  /** 等待中的定时器 */
  private pendingTimers: Set<{
    timerId: any;
    resolve: (value: any) => void;
    context: any;
  }> = new Set();

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param delay 延迟时间（毫秒）
   * @param nextNodeId 下一个节点ID
   */
  constructor(
    id: string,
    name: string,
    private delay: number,
    private nextNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param _context 流程上下文（未使用）
   * @returns 执行结果（Promise）
   */
  public execute(context: any): Promise<any> {
    // 测试环境中立即返回，生产环境使用定时器
    if (isTestEnvironment()) {
      return Promise.resolve({
        timer: 'completed',
        delay: this.delay,
        timestamp: Date.now(),
      });
    }

    return new Promise((resolve) => {
      const entry = {
        timerId: null as any,
        resolve,
        context,
      };

      entry.timerId = setTimeout(() => {
        this.pendingTimers.delete(entry);
        resolve({
          timer: 'completed',
          delay: this.delay,
          timestamp: Date.now(),
        });
      }, this.delay);

      this.pendingTimers.add(entry);
    });
  }

  /**
   * 获取下一个节点ID
   * @param _context 流程上下文（未使用）
   * @param _result 执行结果（未使用）
   * @returns 下一个节点ID
   */
  public getNextNodeId(_context: any, _result?: any): string {
    return this.nextNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 后继节点ID数组
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.nextNodeId];
  }

  /**
   * 取消等待中的定时器
   * @param context 流程上下文（传入时只取消该实例的定时器）
   */
  public override cancel(context?: any): void {
    this.pendingTimers.forEach((entry) => {
      if (context !== undefined && entry.context !== context) {
        return;
      }

      clearTimeout(entry.timerId);
      entry.resolve({
        timer: 'cancelled',
        delay: this.delay,
        timestamp: Date.now(),
      });
      this.pendingTimers.delete(entry);
    });
  }
}

/**
 * 延迟节点类
 * 基于相对时间的延迟执行
 */
export class DelayNode extends BaseProcessNode {
  /** 等待中的延迟定时器 */
  private pendingTimers: Set<{
    timerId: any;
    resolve: (value: any) => void;
    startTime: number;
    context: any;
  }> = new Set();

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param delay 延迟时间（毫秒）
   * @param nextNodeId 下一个节点ID
   */
  constructor(
    id: string,
    name: string,
    private delay: number,
    private nextNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param context 流程上下文
   * @returns 执行结果（Promise）
   */
  public execute(context: any): Promise<any> {
    const startTime = context.startTime || Date.now();

    // 测试环境中立即返回，生产环境使用定时器
    if (isTestEnvironment()) {
      return Promise.resolve({
        delay: 'completed',
        duration: this.delay,
        startTime,
      });
    }

    return new Promise((resolve) => {
      const entry = {
        timerId: null as any,
        resolve,
        startTime,
        context,
      };

      entry.timerId = setTimeout(() => {
        this.pendingTimers.delete(entry);
        resolve({
          delay: 'completed',
          duration: this.delay,
          startTime,
        });
      }, this.delay);

      this.pendingTimers.add(entry);
    });
  }

  /**
   * 获取下一个节点ID
   * @param _context 流程上下文（未使用）
   * @param _result 执行结果（未使用）
   * @returns 下一个节点ID
   */
  public getNextNodeId(_context: any, _result?: any): string {
    return this.nextNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 后继节点ID数组
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.nextNodeId];
  }

  /**
   * 取消等待中的延迟定时器
   * @param context 流程上下文（传入时只取消该实例的定时器）
   */
  public override cancel(context?: any): void {
    this.pendingTimers.forEach((entry) => {
      if (context !== undefined && entry.context !== context) {
        return;
      }

      clearTimeout(entry.timerId);
      entry.resolve({
        delay: 'cancelled',
        duration: this.delay,
        startTime: entry.startTime,
      });
      this.pendingTimers.delete(entry);
    });
  }
}

/**
 * 单次 setTimeout 的最大延迟（约 24.8 天）
 */
const MAX_TIMEOUT = 2_147_483_647;

/**
 * Cron 等待中的定时器
 */
interface CronTimerEntry {
  timerId: any;
  resolve: (value: any) => void;
  context: any;
  targetTime: number;
}

/**
 * Cron定时器节点类
 * 支持基于cron表达式的定时执行
 */
export class CronNode extends BaseProcessNode {
  /** 等待中的定时器 */
  private pendingTimers: Set<CronTimerEntry> = new Set();

  /**
   * 构造函数
   * @param id 节点ID
   * @param name 节点名称
   * @param cronExpression cron表达式
   * @param nextNodeId 下一个节点ID
   */
  constructor(
    id: string,
    name: string,
    private cronExpression: string,
    private nextNodeId: string,
  ) {
    super(id, name, 'task');
  }

  /**
   * 执行节点
   * @param _context 流程上下文（未使用）
   * @returns 执行结果（Promise）
   */
  public execute(context: any): Promise<any> {
    const nextExecution = nextCronTime(this.cronExpression).getTime();

    // 测试环境中立即返回，生产环境使用定时器
    if (isTestEnvironment()) {
      return Promise.resolve({
        cron: 'triggered',
        expression: this.cronExpression,
        nextExecution,
      });
    }

    return new Promise((resolve) => {
      const entry: CronTimerEntry = {
        timerId: null,
        resolve,
        context,
        targetTime: nextExecution,
      };

      this.pendingTimers.add(entry);
      this.schedule(entry);
    });
  }

  /**
   * 调度下一次检查
   * @param entry 定时器条目
   */
  private schedule(entry: CronTimerEntry): void {
    const remaining = entry.targetTime - Date.now();
    const wait = Math.max(0, Math.min(remaining, MAX_TIMEOUT));

    entry.timerId = setTimeout(() => {
      if (entry.targetTime - Date.now() > 0) {
        this.schedule(entry);
        return;
      }

      this.pendingTimers.delete(entry);
      entry.resolve({
        cron: 'triggered',
        expression: this.cronExpression,
        nextExecution: entry.targetTime,
      });
    }, wait);
  }

  /**
   * 获取下一个节点ID
   * @param _context 流程上下文（未使用）
   * @param _result 执行结果（未使用）
   * @returns 下一个节点ID
   */
  public getNextNodeId(_context: any, _result?: any): string {
    return this.nextNodeId;
  }

  /**
   * 获取静态后继节点ID
   * @returns 后继节点ID数组
   */
  public override getStaticNextNodeIds(): string[] {
    return [this.nextNodeId];
  }

  /**
   * 取消等待中的定时器
   * @param context 流程上下文（传入时只取消该实例的定时器）
   */
  public override cancel(context?: any): void {
    this.pendingTimers.forEach((entry) => {
      if (context !== undefined && entry.context !== context) {
        return;
      }

      clearTimeout(entry.timerId);
      entry.resolve({
        cron: 'cancelled',
        expression: this.cronExpression,
        nextExecution: entry.targetTime,
      });
      this.pendingTimers.delete(entry);
    });
  }
}
