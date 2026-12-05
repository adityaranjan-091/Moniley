import { ObjectId } from "mongodb";

export function parseObjectId(id: string | null | undefined): ObjectId | null {
  if (!id || !ObjectId.isValid(id)) {
    return null;
  }
  return new ObjectId(id);
}

export function parsePositiveAmount(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  return num;
}

export function parseNonNegativeAmount(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }
  return num;
}

export function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getUtcMonthBounds(date = new Date()): {
  start: Date;
  end: Date;
} {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  return {
    start: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999)),
  };
}

export function getUtcPeriodBounds(
  type: "monthly" | "yearly",
  targetYear: number,
  targetMonth: number,
) {
  if (type === "monthly") {
    return {
      currentStart: new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0, 0)),
      currentEnd: new Date(
        Date.UTC(targetYear, targetMonth + 1, 0, 23, 59, 59, 999),
      ),
      previousStart: new Date(
        Date.UTC(targetYear, targetMonth - 1, 1, 0, 0, 0, 0),
      ),
      previousEnd: new Date(
        Date.UTC(targetYear, targetMonth, 0, 23, 59, 59, 999),
      ),
    };
  }

  return {
    currentStart: new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0)),
    currentEnd: new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999)),
    previousStart: new Date(Date.UTC(targetYear - 1, 0, 1, 0, 0, 0, 0)),
    previousEnd: new Date(Date.UTC(targetYear - 1, 11, 31, 23, 59, 59, 999)),
  };
}

export function parseValidDate(input: unknown, fallback = new Date()): Date {
  if (!input) return fallback;
  const parsed = new Date(String(input));
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}
