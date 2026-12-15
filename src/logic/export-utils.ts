/**
 * 可视化导出工具
 * 供 Mermaid 与 DOT 导出器复用。
 */

/**
 * 转义 Mermaid 标签
 * @param value 原始文本
 * @returns 可安全放入 Mermaid 标签的文本
 */
export function escapeMermaidLabel(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, "'")
    .replace(/\r?\n/g, ' ')
    .trim();
}

/**
 * 转义 DOT 标签
 * @param value 原始文本
 * @returns 可安全放入 DOT 引号字符串的文本
 */
export function escapeDotLabel(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n');
}

/**
 * 将文本包装为 DOT 引号字符串
 * @param value 原始文本
 * @returns DOT 字符串
 */
export function quoteDot(value: string): string {
  return `"${escapeDotLabel(value)}"`;
}
