/**
 * 克隆快照中的上下文
 * 优先使用 JSON 深拷贝；无法序列化时回退为原值。
 * @param value 原始值
 * @returns 克隆值
 */
export function cloneSnapshotValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  try {
    const cloned: unknown = JSON.parse(JSON.stringify(value));
    return cloned as T;
  } catch {
    return value;
  }
}
