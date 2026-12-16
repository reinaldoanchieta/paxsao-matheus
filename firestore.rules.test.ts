/**
 * Phase 0: Dirty Dozen Adversarial Security Payloads Specification
 * Verifies every invariant defined in security_spec.md against the Firestore schema.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read/write',
    operation: 'get',
    path: '/users/userA/transactions/tx-1',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email write',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: false },
    payload: { ownerId: 'userA', email: 'userA@example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant list query',
    operation: 'list',
    path: '/users/userA/transactions',
    auth: { uid: 'userB', email: 'userB@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing on create',
    operation: 'create',
    path: '/users/userB/companies/emp-1',
    auth: { uid: 'userB', email: 'userB@example.com', email_verified: true },
    payload: { ownerId: 'userA', cnpj: '12.345.678/0001-90' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Ghost / shadow field injection',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA', email: 'userA@example.com', isVerified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Self-assigned role escalation',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA', email: 'userA@example.com', role: 'ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Email spoofing without verification',
    operation: 'get',
    path: '/users/userB/transactions/tx-1',
    auth: { uid: 'attacker', email: 'grupopaxsaomatheus@gmail.com', email_verified: false },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Document ID poisoning (invalid chars / >128)',
    operation: 'create',
    path: `/users/userA/companies/${'x'.repeat(130)}`,
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized string value poisoning',
    operation: 'create',
    path: '/users/userA/transactions/tx-1',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA', descricao: 'a'.repeat(300) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid enum or date format bypass',
    operation: 'create',
    path: '/users/userA/transactions/tx-1',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA', tipo: 'INVALID', dataVencimento: '15/12/2026' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client timestamp forgery on create',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userA', email: 'userA@example.com', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable ownerId mutation on update',
    operation: 'update',
    path: '/users/userA/companies/emp-1',
    auth: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { ownerId: 'userB' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
