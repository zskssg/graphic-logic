import { cloneSnapshotValue } from '../../utils/snapshot';
import { BaseStateMachine } from './BaseStateMachine';
import { HierarchicalStateInterface, StateMachineSnapshot } from './interfaces';

/**
 * 分层状态机类
 * 支持状态嵌套、继承和父子状态关系
 */
export class HierarchicalStateMachine extends BaseStateMachine {
  /** 当前活动的状态路径 */
  private activeStatePath: string[] = [];

  /**
   * 添加状态
   * @param state 状态对象
   */
  public override addState(state: HierarchicalStateInterface): void {
    super.addState(state);

    // 如果有父状态，将此状态添加到父状态的子列表中
    if (state.parent) {
      const parentState = this.states.get(state.parent);
      if (parentState) {
        (parentState as HierarchicalStateInterface).children.push(state.name);
      }
    }
  }

  /**
   * 初始化状态机
   * @param initialStateName 初始状态名称
   */
  public override initialize(initialStateName: string): void {
    const resolvedStateName = this.resolveDefaultState(initialStateName);
    const initialState = this.states.get(resolvedStateName);
    if (!initialState) {
      throw new Error(`State "${initialStateName}" not found`);
    }

    // 重新初始化时先退出当前活动路径（从叶到根）
    for (let i = this.activeStatePath.length - 1; i >= 0; i--) {
      const previousStateName = this.activeStatePath[i];
      if (!previousStateName) {
        continue;
      }
      const previousState = this.states.get(previousStateName);
      if (previousState) {
        previousState.exit(this.context);
        this.events.emit('state:exit', { state: previousStateName });
      }
    }

    // 构建状态路径
    this.activeStatePath = this.buildStatePath(resolvedStateName);

    // 从根状态开始进入
    for (const stateName of this.activeStatePath) {
      const state = this.states.get(stateName);
      if (state) {
        state.enter(this.context);
        this.events.emit('state:enter', { state: stateName });
      }
    }

    this.currentState = resolvedStateName;
  }

  /**
   * 更新状态机
   * @param deltaTime 时间增量
   */
  public override update(deltaTime: number): void {
    // 更新所有活动状态（从根到叶）
    for (const stateName of this.activeStatePath) {
      const state = this.states.get(stateName);
      if (state) {
        state.update(this.context, deltaTime);
      }
    }

    // 检查转换
    this.checkTransitions(deltaTime);
  }

  /**
   * 手动切换状态
   * @param stateName 目标状态名称
   */
  public override changeState(stateName: string): void {
    if (!this.states.has(stateName)) {
      throw new Error(`State "${stateName}" not found`);
    }

    const resolvedStateName = this.resolveDefaultState(stateName);

    if (this.currentState === resolvedStateName) {
      return;
    }

    const newStatePath = this.buildStatePath(resolvedStateName);
    const commonPrefix = this.findCommonPrefix(this.activeStatePath, newStatePath);

    // 退出不再活动的状态（从叶到公共前缀）
    for (let i = this.activeStatePath.length - 1; i >= commonPrefix; i--) {
      const pathStateName = this.activeStatePath[i];
      if (pathStateName) {
        const state = this.states.get(pathStateName);
        if (state) {
          state.exit(this.context);
          this.events.emit('state:exit', { state: pathStateName });
        }
      }
    }

    // 进入新的状态（从公共前缀到新状态）
    for (let i = commonPrefix; i < newStatePath.length; i++) {
      const pathStateName = newStatePath[i];
      if (pathStateName) {
        const state = this.states.get(pathStateName);
        if (state) {
          state.enter(this.context);
          this.events.emit('state:enter', { state: pathStateName });
        }
      }
    }

    this.activeStatePath = newStatePath;
    this.currentState = resolvedStateName;
  }

  /**
   * 获取当前活动的所有状态
   * @returns 活动状态名称数组
   */
  public getActiveStates(): string[] {
    return [...this.activeStatePath];
  }

  /**
   * 获取状态机快照
   * @returns 包含活动状态路径的快照
   */
  public override getSnapshot(): StateMachineSnapshot {
    return {
      ...super.getSnapshot(),
      activeStates: this.getActiveStates(),
    };
  }

  /**
   * 恢复状态机快照
   * @param snapshot 状态机快照
   */
  public override restoreSnapshot(snapshot: StateMachineSnapshot): void {
    if (snapshot.version !== 1) {
      throw new Error(`Unsupported snapshot version: ${snapshot.version}`);
    }

    const activeStates = snapshot.activeStates;
    const fallbackState = activeStates?.[activeStates.length - 1] ?? '';
    const targetState = snapshot.currentState || fallbackState;

    this.context = cloneSnapshotValue(snapshot.context);
    if (targetState) {
      this.initialize(targetState);
      return;
    }

    this.activeStatePath = [];
    this.currentState = '';
  }

  /**
   * 解析状态的默认子状态链
   * @param stateName 状态名称
   * @returns 最终进入的状态名称
   */
  private resolveDefaultState(stateName: string): string {
    let currentStateName = stateName;
    const visited = new Set<string>();

    while (!visited.has(currentStateName)) {
      visited.add(currentStateName);
      const state = this.states.get(currentStateName) as HierarchicalStateInterface | undefined;

      if (!state?.defaultChild || !this.states.has(state.defaultChild)) {
        break;
      }

      currentStateName = state.defaultChild;
    }

    return currentStateName;
  }

  /**
   * 构建状态路径（从根到当前状态）
   * @param stateName 状态名称
   * @returns 状态路径数组
   */
  private buildStatePath(stateName: string): string[] {
    const path: string[] = [];
    let currentStateName = stateName;

    while (currentStateName) {
      path.unshift(currentStateName);
      const state = this.states.get(currentStateName);
      if (!state) break;

      const hierarchicalState = state as HierarchicalStateInterface;
      currentStateName = hierarchicalState.parent || '';
    }

    return path;
  }

  /**
   * 查找两个状态路径的公共前缀
   * @param path1 路径1
   * @param path2 路径2
   * @returns 公共前缀长度
   */
  private findCommonPrefix(path1: string[], path2: string[]): number {
    let length = 0;
    while (length < path1.length && length < path2.length && path1[length] === path2[length]) {
      length++;
    }
    return length;
  }

  /**
   * 检查是否处于指定状态或其子状态
   * @param stateName 状态名称
   * @returns 是否处于该状态或其子状态
   */
  public isInStateOrSubstate(stateName: string): boolean {
    return this.activeStatePath.includes(stateName);
  }
}
