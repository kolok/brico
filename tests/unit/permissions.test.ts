import { describe, expect, it } from "vitest";
import { ACTIONS, ROLE_PERMISSIONS, ROLES, can } from "@/lib/permissions";

describe("permissions matrix", () => {
  it("grants nothing without a role", () => {
    for (const action of ACTIONS) expect(can(null, action)).toBe(false);
  });

  it("is cumulative: READER ⊂ WRITER ⊂ ADMIN", () => {
    for (const a of ROLE_PERMISSIONS.READER) expect(ROLE_PERMISSIONS.WRITER.has(a)).toBe(true);
    for (const a of ROLE_PERMISSIONS.WRITER) expect(ROLE_PERMISSIONS.ADMIN.has(a)).toBe(true);
  });

  it("keeps readers read-only", () => {
    for (const a of ROLE_PERMISSIONS.READER) expect(a.endsWith(":view")).toBe(true);
    expect(can("READER", "criterion:update")).toBe(false);
    expect(can("READER", "comment:create")).toBe(false);
    expect(can("READER", "ai:use")).toBe(false);
  });

  it("lets writers audit but not administer", () => {
    for (const a of [
      "project:create",
      "audit:create",
      "criterion:update",
      "comment:create",
      "ai:use",
    ] as const) {
      expect(can("WRITER", a)).toBe(true);
    }
    for (const a of [
      "member:manage",
      "aiProvider:manage",
      "aiProvider:view",
      "library:import",
      "org:delete",
      "tag:manage",
    ] as const) {
      expect(can("WRITER", a)).toBe(false);
    }
  });

  it("gives admins every action", () => {
    for (const a of ACTIONS) expect(can("ADMIN", a)).toBe(true);
  });

  it("lists every role", () => {
    expect([...ROLES].sort()).toEqual(Object.keys(ROLE_PERMISSIONS).sort());
  });
});
