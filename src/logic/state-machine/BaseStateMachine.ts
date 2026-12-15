import { EventEmitter, EventListener } from '../../utils/event-emitter';
import { cloneSnapshotValue } from '../../utils/snapshot';
import {
  StateInterface,
  TransitionInterface,
  StateMachineInterface,
  StateMachineEvents,
  StateMachineSnapshot,
} from './interfaces';

/**
 * 基础状态机类
 * 提供状态机的核心功能实现
 */
export class BaseStateMachine implements StateMachineInterface {
  /** 当前状态名称 */
  public currentState: string = '';

  /** 状态集合 */
  protected states: Map<string, StateInterface> = new Map();

  /** 转换集合，按源状态分组 */
  protected transitions: Map<string, TransitionInterface[]> = new Map();

  /** 状态机上下文 */
  protected context: any;

  /** 状态机事件 */
  protected events: EventEmitter<StateMachineEvents> = new EventEmitter<StateMachineEvents>();

  /**
   * 构造函数
   * @param context 状态机上下文
   */
  constructor(context: any = {}) {
    this.context = context;
  }

  /**
   * 初始化状态机
   * @param initialStateName 初始状态名称
   */
  public initialize(initialStateName: string): void {
    if (!this.states.has(initialStateName)) {
      throw new Error(`State "${initialStateName}" not found`);
    }

    // 重新初始化时先退出当前状态
    if (this.currentState) {
      const previousStateName = this.currentState;
      const previousState = this.states.get(previousStateName);
      if (previousState) {
        previousState.exit(this.context);
        this.events.emit('state:exit', { state: previousStateName });
      }
    }

    this.currentState = initialStateName;
    const initialState = this.states.get(initialStateName);
    if (initialState) {
      initialState.enter(this.context);
      this.events.emit('state:enter', { state: initialStateName });
    }
  }

  /**
   * 更新状态机
   * @param deltaTime 时间增量
   */
  public update(deltaTime: number): void {
    if (!this.currentState) {
      throw new Error('State machine not initialized');
    }

    const currentState = this.states.get(this.currentState);
    if (!currentState) {
      throw new Error(`Current state "${this.currentState}" not found`);
    }

    // 更新当前状态
    currentState.update(this.context, deltaTime);

    // 检查是否有可以触发的转换
    this.checkTransitions(deltaTime);
  }

  /**
   * 添加状态
   * @param state 状态对象
   */
  public addState(state: StateInterface): void {
    this.states.set(state.name, state);
  }

  /**
   * 添加转换
   * @param transition 转换对象
   */
  public addTransition(transition: TransitionInterface): void {
    if (!this.transitions.has(transition.from)) {
      this.transitions.set(transition.from, []);
    }
    this.transitions.get(transition.from)!.push(transition);
  }

  /**
   * 手动切换状态
   * @param stateName 目标状态名称
   */
  public changeState(stateName: string): void {
    if (!this.states.has(stateName)) {
      throw new Error(`State "${stateName}" not found`);
    }

    if (this.currentState === stateName) {
      return; // 已经是目标状态，无需切换
    }

    // 退出当前状态
    const currentState = this.states.get(this.currentState);
    if (currentState) {
      currentState.exit(this.context);
      this.events.emit('state:exit', { state: this.currentState });
    }

    // 切换到新状态
    this.currentState = stateName;

    // 进入新状态
    const newState = this.states.get(stateName);
    if (newState) {
      newState.enter(this.context);
      this.events.emit('state:enter', { state: stateName });
    }
  }

  /**
   * 检查是否处于指定状态
   * @param stateName 状态名称
   * @returns 是否处于该状态
   */
  public isInState(stateName: string): boolean {
    return this.currentState === stateName;
  }

  /**
   * 获取所有状态名称
   * @returns 状态名称数组
   */
  public getStates(): string[] {
    return Array.from(this.states.keys());
  }

  /**
   * 获取从当前状态出发的所有转换
   * @returns 转换数组
   */
  public getTransitions(): TransitionInterface[] {
    return [...(this.transitions.get(this.currentState) || [])];
  }

  /**
   * 获取所有转换（副本）
   * @returns 全部转换数组
   */
  public getAllTransitions(): TransitionInterface[] {
    const result: TransitionInterface[] = [];

    this.transitions.forEach((transitions) => {
      result.push(...transitions.map((transition) => ({ ...transition })));
    });

    return result;
  }

  /**
   * 订阅状态机事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  public on<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): () => void {
    return this.events.on(event, listener);
  }

  /**
   * 取消订阅状态机事件
   * @param event 事件名称
   * @param listener 监听器
   */
  public off<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): void {
    this.events.off(event, listener);
  }

  /**
   * 只订阅一次状态机事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  public once<K extends keyof StateMachineEvents>(
    event: K,
    listener: EventListener<StateMachineEvents[K]>,
  ): () => void {
    return this.events.once(event, listener);
  }

  /**
   * 获取状态机快照
   * @returns 状态机快照
   */
  public getSnapshot(): StateMachineSnapshot {
    return {
      version: 1,
      currentState: this.currentState,
      context: cloneSnapshotValue(this.context),
    };
  }

  /**
   * 恢复状态机快照
   * 恢复时会重新进入快照中的状态，并触发 state:enter 事件。
   * @param snapshot 状态机快照
   */
  public restoreSnapshot(snapshot: StateMachineSnapshot): void {
    if (snapshot.version !== 1) {
      throw new Error(`Unsupported snapshot version: ${snapshot.version}`);
    }

    this.context = cloneSnapshotValue(snapshot.context);
    if (snapshot.currentState) {
      this.initialize(snapshot.currentState);
      return;
    }

    this.currentState = '';
  }

  /**
   * 检查转换条件并执行转换
   * @param deltaTime 时间增量
   */
  protected checkTransitions(deltaTime?: number): void {
    const stateTransitions = this.transitions.get(this.currentState);
    if (!stateTransitions) {
      return;
    }

    for (const transition of stateTransitions) {
      if (transition.condition.canTransition(this.context, deltaTime)) {
        const payload: StateMachineEvents['transition'] = transition.label
          ? { from: transition.from, to: transition.to, label: transition.label }
          : { from: transition.from, to: transition.to };
        this.events.emit('transition', payload);

        // 执行转换动作（如果有）
        if (transition.action) {
          transition.action(this.context);
        }

        // 切换状态
        this.changeState(transition.to);
        transition.condition.reset?.();
        break; // 一次只执行一个转换
      }
    }
  }

  /**
   * 设置状态机上下文
   * @param context 上下文对象
   */
  public setContext(context: any): void {
    this.context = context;
  }

  /**
   * 获取状态机上下文
   * @returns 上下文对象
   */
  public getContext(): any {
    return this.context;
  }
}
