import { describe, it, expect, beforeEach } from "bun:test";
import { ACTIVITY_LOG_RETENTION_DAYS } from "../src/config/env";
import {
  cleanupExpiredActivityLogs,
  maybeCleanupExpiredActivityLogs,
  resetActivityLogCleanupThrottle,
} from "../src/shared/activity-log";

describe("Activity Log 30-Day Retention Unit Tests", () => {
  beforeEach(() => {
    resetActivityLogCleanupThrottle();
  });

  it("1. Configures default activity log retention to 30 days", () => {
    expect(ACTIVITY_LOG_RETENTION_DAYS).toBe(30);
  });

  it("2. cleanupExpiredActivityLogs issues parameterized 30-day DELETE query and returns deleted count", async () => {
    let capturedSql = "";
    let capturedValues: unknown[] = [];

    const mockSql = (strings: TemplateStringsArray, ...values: unknown[]) => {
      capturedSql = strings.join("?");
      capturedValues = values;
      return Promise.resolve({ count: 7 });
    };

    const deleted = await cleanupExpiredActivityLogs(
      ACTIVITY_LOG_RETENTION_DAYS,
      mockSql as any
    );

    expect(deleted).toBe(7);
    expect(capturedSql).toContain("DELETE FROM activity_logs");
    expect(capturedSql).toContain("make_interval(days => ?)");
    expect(capturedValues).toEqual([30]);
  });

  it("3. cleanupExpiredActivityLogs clamps retention days to at least 1 and handles DB errors gracefully", async () => {
    let capturedValues: unknown[] = [];
    const mockSql = (_strings: TemplateStringsArray, ...values: unknown[]) => {
      capturedValues = values;
      return Promise.resolve({ count: 2 });
    };

    const deleted = await cleanupExpiredActivityLogs(0, mockSql as any);
    expect(deleted).toBe(2);
    expect(capturedValues).toEqual([1]);

    const failingSql = () => Promise.reject(new Error("DB connection lost"));
    const errorResult = await cleanupExpiredActivityLogs(30, failingSql as any);
    expect(errorResult).toBe(0);
  });

  it("4. maybeCleanupExpiredActivityLogs throttles repeated runs and deduplicates concurrent calls", async () => {
    let callCount = 0;
    const mockCleanup = async () => {
      callCount += 1;
      await new Promise((r) => setTimeout(r, 10));
      return 3;
    };

    // Concurrent calls share one cleanup execution
    const [first, concurrent] = await Promise.all([
      maybeCleanupExpiredActivityLogs(60_000, 100_000, mockCleanup),
      maybeCleanupExpiredActivityLogs(60_000, 100_005, mockCleanup),
    ]);
    expect(first).toBe(3);
    expect(concurrent).toBe(3);
    expect(callCount).toBe(1);

    // Call within throttle window is skipped
    const skipped = await maybeCleanupExpiredActivityLogs(60_000, 130_000, mockCleanup);
    expect(skipped).toBeNull();
    expect(callCount).toBe(1);

    // Call after throttle window expires runs again
    const rerun = await maybeCleanupExpiredActivityLogs(60_000, 165_000, mockCleanup);
    expect(rerun).toBe(3);
    expect(callCount).toBe(2);
  });
});
