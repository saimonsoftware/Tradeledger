import { describe, expect, it } from "vitest";

import {
  COACH_RULE_CATEGORIES,
  RULE_CATEGORIES,
  RULE_CATEGORY_LABELS,
  ruleSchema,
} from "@/lib/validation/rules";

describe("rule categories", () => {
  it("keeps the coach's propose_rule categories frozen (tool definitions must never change)", () => {
    expect([...COACH_RULE_CATEGORIES]).toEqual([
      "entry",
      "exit",
      "risk",
      "discipline",
      "schedule",
      "other",
    ]);
  });

  it("offers Psychology and Technicals for the dashboard", () => {
    expect(RULE_CATEGORIES).toContain("psychology");
    expect(RULE_CATEGORIES).toContain("technical");
    expect(RULE_CATEGORY_LABELS.technical).toBe("Technicals");
    expect(
      ruleSchema.safeParse({ title: "No revenge trades", category: "psychology" }).success,
    ).toBe(true);
    expect(ruleSchema.safeParse({ title: "x", category: "mindset" }).success).toBe(false);
  });
});
