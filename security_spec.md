# Security Specification (`security_spec.md`)

## Phase 0: Data Invariants
1. **Workspace Isolation**: Every subcollection (`companies`, `categories`, `bankAccounts`, `transactions`, `appUsers`) lives under `/users/{userId}` and MUST match an existing `/users/{userId}` workspace whose `ownerId == request.auth.uid` (and `request.auth.token.email_verified == true`), or an explicitly verified system admin.
2. **Identity & Ownership Integrity**: Every document MUST carry `ownerId == request.auth.uid` on creation; `ownerId` and `createdAt` are immutable on updates.
3. **Temporal Integrity**: `createdAt` on create and `updatedAt` on update MUST equal `request.time`.
4. **Strict Field & Size Bounds**: Every document enforces exact required/allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and explicit `.size()` limits on all strings and valid numeric ranges.
5. **Path ID Hardening**: All single-document path IDs (`userId`, `companyId`, `categoryId`, `accountId`, `transactionId`, `appUserId`) MUST satisfy `^[a-zA-Z0-9_-]+$` and `size() <= 128`.
6. **PII & Credential Isolation**: `/users/{userId}` (email) and `/users/{userId}/appUsers/{appUserId}` (PBKDF2 hashes) are readable only by the verified owner (`isOwner(userId)`) or verified admin (`isAdmin()`).
7. **Secure List Queries**: Every `allow list` validates `resource.data.ownerId == request.auth.uid` (or `isAdmin()`) directly in the rule.

## Phase 0: "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: Any access with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified email write**: `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-tenant read/list**: User B attempting `get` or `list` on `/users/userA/transactions` -> `PERMISSION_DENIED`.
4. **Identity spoofing on create**: User B creating `/users/userB/companies/c1` with `ownerId: "userA"` -> `PERMISSION_DENIED`.
5. **Ghost / shadow field injection**: Creating a company or workspace with extra field `isAdmin: true` or `isVerified: true` -> `PERMISSION_DENIED`.
6. **Self-assigned role escalation**: Creating `/users/{uid}` with extra `role: "ADMIN"` -> `PERMISSION_DENIED`.
7. **Email spoofing without verification**: Spoofing admin email with `email_verified: false` -> `PERMISSION_DENIED`.
8. **ID poisoning**: Document ID exceeding 128 chars or containing invalid symbols (`../bad$id`) -> `PERMISSION_DENIED`.
9. **Resource exhaustion / oversized string**: `descricao` > 250 chars or `observacoes` > 500 chars -> `PERMISSION_DENIED`.
10. **Invalid enum / regex bypass**: Transaction `tipo: "INVALID"` or `dataVencimento: "15/12/2026"` -> `PERMISSION_DENIED`.
11. **Client timestamp forgery**: Setting `createdAt` or `updatedAt` to a past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
12. **Immutable field mutation on update**: Changing `ownerId` or `createdAt` during `update` -> `PERMISSION_DENIED`.
