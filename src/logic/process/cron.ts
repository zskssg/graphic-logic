/** Cron 字段 */
export interface CronFields {
  /** 分钟，0-59 */
  minutes: number[];
  /** 小时，0-23 */
  hours: number[];
  /** 日期，1-31 */
  daysOfMonth: number[];
  /** 月份，1-12 */
  months: number[];
  /** 星期，0-6（0 为周日） */
  daysOfWeek: number[];
}

/** 解析后的 Cron 表达式 */
interface ParsedCron extends CronFields {
  /** 日期字段是否为通配符 */
  daysOfMonthWildcard: boolean;
  /** 星期字段是否为通配符 */
  daysOfWeekWildcard: boolean;
}

/** 最大搜索天数（约 5 年） */
const MAX_SEARCH_DAYS = 366 * 5;

/**
 * 解析单个 Cron 字段
 * @param field 字段文本
 * @param min 最小值
 * @param max 最大值
 * @param normalize 可选的取值归一化函数
 * @returns 排序后的取值数组
 */
function parseField(
  field: string,
  min: number,
  max: number,
  normalize?: (value: number) => number,
): number[] {
  if (!field) {
    throw new Error('Cron field must not be empty');
  }

  const values = new Set<number>();

  for (const part of field.split(',')) {
    if (!part) {
      throw new Error(`Invalid cron field "${field}"`);
    }

    const segments = part.split('/');
    if (segments.length > 2) {
      throw new Error(`Invalid cron step in "${part}"`);
    }

    const rangeText = segments[0] ?? '';
    const stepText = segments[1];
    const step = stepText === undefined ? 1 : Number(stepText);

    if (!Number.isInteger(step) || step <= 0) {
      throw new Error(`Invalid cron step "${stepText}"`);
    }
    if (!rangeText) {
      throw new Error(`Invalid cron range "${part}"`);
    }

    let start: number;
    let end: number;

    if (rangeText === '*' || rangeText === '?') {
      start = min;
      end = max;
    } else if (rangeText.includes('-')) {
      const rangeSegments = rangeText.split('-');
      if (rangeSegments.length !== 2 || !rangeSegments[0] || !rangeSegments[1]) {
        throw new Error(`Invalid cron range "${rangeText}"`);
      }
      start = Number(rangeSegments[0]);
      end = Number(rangeSegments[1]);
    } else {
      start = Number(rangeText);
      end = stepText === undefined ? start : max;
    }

    if (!Number.isInteger(start) || !Number.isInteger(end)) {
      throw new Error(`Invalid cron value in "${part}"`);
    }
    if (start < min || start > max || end < min || end > max || start > end) {
      throw new Error(`Cron value out of range in "${part}"`);
    }

    for (let value = start; value <= end; value += step) {
      values.add(normalize ? normalize(value) : value);
    }
  }

  return [...values].sort((left, right) => left - right);
}

/**
 * 解析 Cron 表达式（5 字段：分 时 日 月 周）
 * @param expression Cron 表达式
 * @returns 解析结果
 */
function parseCron(expression: string): ParsedCron {
  if (!expression || expression.trim() === '') {
    throw new Error('Cron expression must not be empty');
  }

  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error(`Cron expression must have exactly 5 fields, got ${parts.length}`);
  }

  const [
    minuteField = '',
    hourField = '',
    dayOfMonthField = '',
    monthField = '',
    dayOfWeekField = '',
  ] = parts;

  return {
    minutes: parseField(minuteField, 0, 59),
    hours: parseField(hourField, 0, 23),
    daysOfMonth: parseField(dayOfMonthField, 1, 31),
    months: parseField(monthField, 1, 12),
    daysOfWeek: parseField(dayOfWeekField, 0, 7, (value) => (value === 7 ? 0 : value)),
    daysOfMonthWildcard: dayOfMonthField === '*' || dayOfMonthField === '?',
    daysOfWeekWildcard: dayOfWeekField === '*' || dayOfWeekField === '?',
  };
}

/**
 * 判断日期部分是否匹配
 * @param parsed 解析后的 Cron
 * @param date 日期
 * @returns 是否匹配
 */
function matchesDay(parsed: ParsedCron, date: Date): boolean {
  const dayOfMonthMatch = parsed.daysOfMonth.includes(date.getDate());
  const dayOfWeekMatch = parsed.daysOfWeek.includes(date.getDay());

  if (parsed.daysOfMonthWildcard && parsed.daysOfWeekWildcard) {
    return true;
  }
  if (parsed.daysOfMonthWildcard) {
    return dayOfWeekMatch;
  }
  if (parsed.daysOfWeekWildcard) {
    return dayOfMonthMatch;
  }

  // 标准 cron：日期与星期同时受限时，满足其一即可
  return dayOfMonthMatch || dayOfWeekMatch;
}

/**
 * 解析 Cron 表达式
 * 支持 `*`、`?`、列表、范围、步长，使用本地时间。
 * @param expression Cron 表达式
 * @returns 各字段的取值
 */
export function parseCronExpression(expression: string): CronFields {
  const parsed = parseCron(expression);

  return {
    minutes: [...parsed.minutes],
    hours: [...parsed.hours],
    daysOfMonth: [...parsed.daysOfMonth],
    months: [...parsed.months],
    daysOfWeek: [...parsed.daysOfWeek],
  };
}

/**
 * 判断指定时间是否匹配 Cron 表达式
 * @param expression Cron 表达式
 * @param date 时间
 * @returns 是否匹配
 */
export function matchesCron(expression: string, date: Date): boolean {
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date');
  }

  const parsed = parseCron(expression);

  return (
    parsed.months.includes(date.getMonth() + 1) &&
    matchesDay(parsed, date) &&
    parsed.hours.includes(date.getHours()) &&
    parsed.minutes.includes(date.getMinutes())
  );
}

/**
 * 计算下一次匹配时间
 * @param expression Cron 表达式
 * @param from 起始时间，默认当前时间
 * @returns 下一次匹配时间
 */
export function nextCronTime(expression: string, from: Date = new Date()): Date {
  if (Number.isNaN(from.getTime())) {
    throw new Error('Invalid from date');
  }

  const parsed = parseCron(expression);
  const start = new Date(from.getTime());
  start.setSeconds(0, 0);
  start.setMinutes(start.getMinutes() + 1);

  const startTime = start.getTime();
  const startYear = start.getFullYear();
  const startMonth = start.getMonth();
  const startDate = start.getDate();

  for (let offset = 0; offset < MAX_SEARCH_DAYS; offset++) {
    const day = new Date(startYear, startMonth, startDate + offset);

    if (!parsed.months.includes(day.getMonth() + 1)) {
      continue;
    }
    if (!matchesDay(parsed, day)) {
      continue;
    }

    for (const hour of parsed.hours) {
      for (const minute of parsed.minutes) {
        const candidate = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          hour,
          minute,
          0,
          0,
        );

        if (candidate.getTime() >= startTime) {
          return candidate;
        }
      }
    }
  }

  throw new Error(`No matching cron time found within 5 years for "${expression}"`);
}
