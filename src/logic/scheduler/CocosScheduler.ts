import { BaseScheduler } from './BaseScheduler';

/**
 * Cocos适配器类
 * 用于在Cocos引擎中使用时间调度器
 */
export class CocosScheduler extends BaseScheduler {
  /**
   * 构造函数
   * @param component Cocos组件实例
   */
  constructor(component: any) {
    super({
      timeProvider: () => Date.now(),
      requestAnimationFrame: (callback) => {
        // Cocos 的 scheduleOnce 不返回 ID，需要保留回调以便 unschedule
        const scheduledCallback = () => callback(Date.now());
        component.scheduleOnce(scheduledCallback, 0);
        return scheduledCallback;
      },
      cancelAnimationFrame: (id) => {
        if (id) {
          component.unschedule(id);
        }
      },
    });
  }
}
