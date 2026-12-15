import { EventListener } from '../../utils/event-emitter';

/**
 * 状态接口
 */
export interface StateInterface {
  /**
   * 状态名称
   */
  name: string;

  /**
   * 进入状态时调用
   * @param context 状态机上下文
   */
  enter(context: any): void;

  /**
   * 更新状态时调用
   * @param context 状态机上下文
   * @param deltaTime 时间增量
   */
  update(context: any, deltaTime: number): void;

  /**
   * 退出状态时调用
   * @param context 状态机上下文
   */
  exit(context: any): void;
}

/**
 * 分层状态接口
 * 支持状态嵌套和继承
 */
export interface HierarchicalStateInterface extends StateInterface {
  /**
   * 父状态名称
   */
  parent?: string;

  /**
   * 子状态列表
   */
  children: string[];

  /**
   * 默认子状态名称
   */
  defaultChild?: string;
}

/**
 * 转换条件接口
 */
export interface TransitionConditionInterface {
  /**
   * 检查是否可以转换到目标状态
   * @param context 状态机上下文
   * @param deltaTime 时间增量（可选，供时间相关条件使用）
   * @returns 是否可以转换
   */
  canTransition(context: any, deltaTime?: number): boolean;

  /**
   * 重置条件内部状态（可选，转换成功后由状态机调用）
   */
  reset?(): void;
}

/**
 * 转换接口
 */
export interface TransitionInterface {
  /**
   * 源状态名称
   */
  from: string;

  /**
   * 目标状态名称
   */
  to: string;

  /**
   * 转换条件
   */
  condition: TransitionConditionInterface;

  /**
   * 转换动作（可选）
   * @param context 状态机上下文
   */
  action?: (context: any) => void;

  /**
   * 转换标签（可选，用于可视化导出）
   */
  label?: string;
}

/**
 * 状态机事件
 */
export interface StateMachineEvents {
  /** 进入状态 */
  'state:enter': { state: string };
  /** 退出状态 */
  'state:exit': { state: string };
  /** 状态转换 */
  transition: { from: string; to: string; label?: string };
}

/**
 * 状态机快照
 */
export interface StateMachineSnapshot {
  /** 快照版本 */
  version: 1;
  /** 当前状态名称 */
  currentState: string;
  /** 状态机上下文 */
  context: unknown;
  /** 分层状态机的活动状态路径 */
  activeStates?: string[];
  /** 下推状态机的状态栈 */
  stack?: string[];
}

/**
 * 状态机接口
 */
export interface StateMachineInterface {
  /**
   * 当前状态名称
   */
  currentState: string;

  /**
   * 初始化状态机
   * @param initialStateName 初始状态名称
   */
  initialize(initialStateName: string): void;

  /**
   * 更新状态机
   * @param deltaTime 时间增量
   */
  update(deltaTime: number): void;

  /**
   * 添加状态
   * @param state 状态对象
   */
  addState(state: StateInterface): void;

  /**
   * 添加转换
   * @param transition 转换对象
   */
  addTransition(transition: TransitionInterface): void;

  /**
   * 手动切换状态
   * @param stateName 目标状态名称
   */
  changeState(stateName: string): void;

  /**
   * 检查是否处于指定状态
   * @param stateName 状态名称
   * @returns 是否处于该状态
   */
  isInState(stateName: string): boolean;

  /**
   * 获取所有状态名称
   * @returns 状态名称数组
   */
  getStates(): string[];

  /**
   * 获取从当前状态出发的所有转换
   * @returns 转换数组
   */
  getTransitions(): TransitionInterface[];

  /**
   * 获取所有转换
   * @returns 全部转换数组
   */
  getAllTransitions(): TransitionInterface[];

  /**
   * 订阅状态机事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  on<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): () => void;

  /**
   * 取消订阅状态机事件
   * @param event 事件名称
   * @param listener 监听器
   */
  off<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): void;

  /**
   * 只订阅一次状态机事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  once<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): () => void;

  /**
   * 获取状态机快照
   * @returns 状态机快照
   */
  getSnapshot(): StateMachineSnapshot;

  /**
   * 恢复状态机快照
   * @param snapshot 状态机快照
   */
  restoreSnapshot(snapshot: StateMachineSnapshot): void;
}
