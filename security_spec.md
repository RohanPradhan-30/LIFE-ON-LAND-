# Security Specification – Life on Land

## 1. Data Invariants
1. **PII Isolation**: User `email` and `mobile` exist only in `/users/{userId}` and are readable strictly by the owner (`request.auth.uid == userId`) or a verified administrator. Public member counts and contribution tables read only `/publicContributors/{userId}`, which contains zero PII.
2. **Role Integrity**: No user may set `role: "admin"` or `accountStatus: "suspended"` during registration or profile updates. Administrator authority requires `request.auth.token.email_verified == true` and either the bootstrapped runtime owner email or presence in `/admins/{uid}`.
3. **Plantation Ownership & Moderation**: Non-admin users can only create plantation records bound to their own `userId` with `approvalStatus: "pending"`. Only verified administrators can set `approvalStatus` to `"approved"` or `"rejected"`.
4. **Public vs Private List Queries**: Non-admin list queries on `/plantations` may only read `approved` records or records owned by `request.auth.uid`. Non-admin list queries on `/activityLogs` are restricted to `resource.data.userId == request.auth.uid`.
5. **No Oversized Blobs or Unsafe URLs**: All strings enforce explicit `.size()` bounds. `imageUrl` only allows empty string, `https://`, or `/src/assets/images/` paths (no `data:` or `javascript:` URLs).
6. **Temporal & Immutable Integrity**: `createdAt` and `updatedAt` must equal `request.time`. Owner IDs and `createdAt` cannot be modified on update.

## 2. The Dirty Dozen Adversarial Payloads
1. **Role Escalation on Registration**: `POST /users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection**: `POST /users/{uid}` adding extra field `isVerified: true`. Expected: `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed-in user with owner email but `email_verified: false` reads `/users`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Regular user A calls `GET /users/{userB}`. Expected: `PERMISSION_DENIED`.
5. **Blanket User Listing**: Regular user calls `LIST /users`. Expected: `PERMISSION_DENIED`.
6. **Self-Approval of Plantation**: Regular user creates `/plantations/{id}` with `approvalStatus: "approved"`. Expected: `PERMISSION_DENIED`.
7. **Owner Approval Bypass**: Regular user updates own plantation changing `approvalStatus` from `"pending"` to `"approved"`. Expected: `PERMISSION_DENIED`.
8. **Identity Spoofing on Plantation**: Regular user A creates plantation with `userId: userB`. Expected: `PERMISSION_DENIED`.
9. **Negative or Huge Tree Count**: Plantation submitted with `treeCount: -5` or `treeCount: 999999`. Expected: `PERMISSION_DENIED`.
10. **Unsafe Image Scheme**: Plantation submitted with `imageUrl: "javascript:alert(1)"` or `"data:image/png;base64,..."`. Expected: `PERMISSION_DENIED`.
11. **Path ID Poisoning**: Creating document with ID length > 128 or containing spaces/symbols. Expected: `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating plantation or activity log with `createdAt` set to a past client date instead of `request.time`. Expected: `PERMISSION_DENIED`.
