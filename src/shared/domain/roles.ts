/** An organization member's role as the API sends it (`EmbaranceRole`). */
export const Roles = { TenantAdmin: 0, ClaimsManager: 1, ClaimsAdjuster: 2, DocumentOperator: 3, Auditor: 4 } as const;

export type RoleName = (typeof Roles)[keyof typeof Roles];

export const RoleKeys: Record<RoleName, keyof typeof Roles> = {
  0: 'TenantAdmin', 1: 'ClaimsManager', 2: 'ClaimsAdjuster', 3: 'DocumentOperator', 4: 'Auditor',
};

/** Roles in the order people choose from: the most permissions first. */
export const RoleOrder: RoleName[] = [0, 1, 2, 3, 4];
