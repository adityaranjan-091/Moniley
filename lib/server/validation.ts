const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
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

export function toPaise(rupees: number): number {
  return Math.round((Number(rupees) || 0) * 100);
}

export function fromPaise(paise: string | number | null | undefined): number {
  const numeric = Number(paise ?? 0);
  return Number.isFinite(numeric) ? numeric / 100 : 0;
}

export function parseValidIsoDate(
  input: unknown,
  fallback = new Date().toISOString().slice(0, 10),
): string {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  if (input) {
    const parsed = new Date(String(input));
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return fallback;
}

export function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthDateRange(now = new Date()): {
  startDate: string;
  endDate: string;
} {
  const year = now.getFullYear();
  const month = now.getMonth();
  return {
    startDate: formatIsoDate(new Date(Date.UTC(year, month, 1))),
    endDate: formatIsoDate(new Date(Date.UTC(year, month + 1, 0))),
  };
}

export function getReportDateRanges(
  type: "monthly" | "yearly",
  targetYear: number,
  targetMonth: number,
) {
  if (type === "monthly") {
    return {
      currentStart: formatIsoDate(new Date(Date.UTC(targetYear, targetMonth, 1))),
      currentEnd: formatIsoDate(
        new Date(Date.UTC(targetYear, targetMonth + 1, 0)),
      ),
      previousStart: formatIsoDate(
        new Date(Date.UTC(targetYear, targetMonth - 1, 1)),
      ),
      previousEnd: formatIsoDate(new Date(Date.UTC(targetYear, targetMonth, 0))),
    };
  }

  return {
    currentStart: formatIsoDate(new Date(Date.UTC(targetYear, 0, 1))),
    currentEnd: formatIsoDate(new Date(Date.UTC(targetYear, 11, 31))),
    previousStart: formatIsoDate(new Date(Date.UTC(targetYear - 1, 0, 1))),
    previousEnd: formatIsoDate(new Date(Date.UTC(targetYear - 1, 11, 31))),
  };
}
