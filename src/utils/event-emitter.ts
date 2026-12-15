/**
 * 事件监听器
 */
export type EventListener<T> = (payload: T) => void;

/**
 * 轻量事件分发器
 * 不依赖 Node.js 的 EventEmitter，可在浏览器、Cocos 与微信小游戏中运行。
 */
export class EventEmitter<Events extends object> {
  /** 事件监听器集合 */
  private listeners: Map<keyof Events, Set<EventListener<never>>> = new Map();

  /**
   * 订阅事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  public on<K extends keyof Events>(event: K, listener: EventListener<Events[K]>): () => void {
    let listeners = this.listeners.get(event);
    if (!listeners) {
      listeners = new Set<EventListener<never>>();
      this.listeners.set(event, listeners);
    }

    listeners.add(listener as EventListener<never>);
    return () => {
      this.off(event, listener);
    };
  }

  /**
   * 只订阅一次事件
   * @param event 事件名称
   * @param listener 监听器
   * @returns 取消订阅函数
   */
  public once<K extends keyof Events>(event: K, listener: EventListener<Events[K]>): () => void {
    const wrapped: EventListener<Events[K]> = (payload) => {
      this.off(event, wrapped);
      listener(payload);
    };

    return this.on(event, wrapped);
  }

  /**
   * 取消订阅
   * @param event 事件名称
   * @param listener 监听器
   */
  public off<K extends keyof Events>(event: K, listener: EventListener<Events[K]>): void {
    const listeners = this.listeners.get(event);
    if (!listeners) {
      return;
    }

    listeners.delete(listener as EventListener<never>);
    if (listeners.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * 触发事件
   * 单个监听器抛错不会影响其他监听器。
   * @param event 事件名称
   * @param payload 事件数据
   */
  public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const listeners = this.listeners.get(event);
    if (!listeners) {
      return;
    }

    for (const listener of Array.from(listeners)) {
      try {
        (listener as EventListener<Events[K]>)(payload);
      } catch (error) {
        console.error('Event listener error:', error);
      }
    }
  }

  /**
   * 移除监听器
   * @param event 事件名称，未提供时移除全部
   */
  public removeAllListeners(event?: keyof Events): void {
    if (event === undefined) {
      this.listeners.clear();
      return;
    }

    this.listeners.delete(event);
  }
}
