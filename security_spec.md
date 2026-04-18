# Jessy - Security Specification

## Data Invariants
1. **Capsules**:
   - Must have a `creatorUid` matching the authenticated user.
   - `isPaid` must default to `false` on creation.
   - `createdAt` must be set to `request.time`.
   - `id` in document must match path variable.
   - Updates are restricted to owners and only for specific fields (unless admin).
   - Once a capsule is marked as `isPaid`, only an admin can change `isPaid`.
2. **Global Music**:
   - Only admins can update or delete.
3. **Users**:
   - Users can only read/write their own profiles.

## The "Dirty Dozen" Payloads (Deny Cases)

1. **Identity Spoofing**: Attempt to create a capsule with a `creatorUid` belonging to another user.
2. **Privilege Escalation**: Attempt to create a capsule with `isPaid: true` without actual payment processed.
3. **Admin Masquerade**: Attempt to perform admin-only operations (deleting global music) without the admin email.
4. **Shadow Update**: Attempt to update `creatorUid` of an existing capsule.
5. **ID Poisoning**: Attempt to create a capsule with an ID containing malicious characters (e.g., `../../etc/passwd`).
6. **Token Usage Forgery**: User attempts to update their own `tokenUsage.costBrl` to 0.
7. **Timestamp Forgery**: User sets `createdAt` to a future date instead of `request.time`.
8. **Plan Jumping**: User updates `plan` from `monthly` to `lifetime` without checkout.
9. **Resource Exhaustion**: Attempt to save a 1MB string in the `trigger` field.
10. **Cross-User Leak**: Authenticated user attempts to `get` a private capsule belonging to another user.
11. **Verification Gap**: User with unverified email attempts to create a capsule.
12. **Orphaned Write**: Attempt to create a capsule without required AI data.

## Test Runner (Logic Verification)
A complete `firestore.rules.test.ts` (conceptual) would verify these scenarios.
