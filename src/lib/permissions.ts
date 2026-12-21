/**
 * Organization-scoped access control.
 *
 * Every Server Action / Route Handler must call `requirePermission` (see
 * `src/lib/session.ts`), which relies on the pure `can()` below. The UI uses
 * `can()` only to hide controls — it is never the security boundary.
 */
import type { Role } from "@/generated/prisma/enums";

export const ACTIONS = [
  "org:view",
  "org:update",
  "org:delete",
  "member:view",
  "member:manage",
  "project:view",
  "project:create",
  "project:update",
  "project:delete",
  "resource:view",
  "resource:create",
  "resource:update",
  "resource:delete",
  "audit:view",
  "audit:create",
  "audit:update",
  "audit:delete",
  "criterion:update",
  "comment:view",
  "comment:create",
  "comment:moderate",
  "ai:use",
  "aiProvider:view",
  "aiProvider:manage",
  "library:view",
  "library:manage",
  "library:import",
  "tag:view",
  "tag:manage",
] as const;

export type Action = (typeof ACTIONS)[number];

const READER: readonly Action[] = [
  "org:view",
  "member:view",
  "project:view",
  "resource:view",
  "audit:view",
  "comment:view",
  "library:view",
  "tag:view",
];

const WRITER: readonly Action[] = [
  ...READER,
  "project:create",
  "project:update",
  "project:delete",
  "resource:create",
  "resource:update",
  "resource:delete",
  "audit:create",
  "audit:update",
  "audit:delete",
  "criterion:update",
  "comment:create",
  "ai:use",
];

const ADMIN: readonly Action[] = [
  ...WRITER,
  "org:update",
  "org:delete",
  "member:manage",
  "comment:moderate",
  "aiProvider:view",
  "aiProvider:manage",
  "library:manage",
  "library:import",
  "tag:manage",
];

export const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<Action>>> = {
  READER: new Set(READER),
  WRITER: new Set(WRITER),
  ADMIN: new Set(ADMIN),
};

export const ROLES: readonly Role[] = ["ADMIN", "WRITER", "READER"];

/** Whether `role` grants `action`. `null` role (not a member) grants nothing. */
export function can(role: Role | null | undefined, action: Action): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].has(action);
}

/** Thrown when the current user lacks a permission. Mapped to 403 / error toast. */
export class ForbiddenError extends Error {
  constructor(public readonly action?: Action) {
    super(action ? `Forbidden: ${action}` : "Forbidden");
    this.name = "ForbiddenError";
  }
}

/** Thrown when a resource does not exist *in the current organization*. Mapped to 404. */
export class NotFoundError extends Error {
  constructor(what = "Resource") {
    super(`${what} not found`);
    this.name = "NotFoundError";
  }
}
