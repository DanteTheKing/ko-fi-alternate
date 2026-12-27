# Security Specification — Daniel Creator Tip Jar

## 1. Data Invariants
1. **Single Public Profile Anchor**: `/creatorPage/profile` holds only public display fields (`displayName`, `handle`, `bio`, `paystackUrl`, `goalAmount`, `currencySymbol`, `earlierSupportersCount`, `earlierSupportersTotal`, `ownerUid`, `createdAt`, `updatedAt`) with zero PII (no email, phone, address, or card numbers).
2. **Owner-Only Mutations**: Only the verified owner account (`email_verified == true` and `email == 'apwokaeliza@gmail.com'`) can create the profile anchor, and only the verified owner (`isBootstrappedOwnerEmail()` matching `existing().ownerUid == request.auth.uid`) can update or delete `creatorPage/profile` or any document in `supporters`.
3. **Immutable Ownership & Timestamps**: `ownerUid` and `createdAt` never change after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Validated URLs & Bounds**: `paystackUrl` must be empty or match `^https://...` (no `javascript:`, `http:`, or data URLs). Every string has a strict `.size()` limit, and `amount` / `goalAmount` must be strictly positive bounded numbers.
5. **Strict Public List Query**: Listing `/supporters` requires `resource.data.amount > 0` so queries must explicitly filter positive paid entries.
6. **Zero Unlisted Shadow Fields**: Both `create` and `update` enforce strict allowlisted keys via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Profile**: Creating `/creatorPage/profile` with extra field `isAdmin: true`.
2. **Unverified Email Spoof**: Writing to `/creatorPage/profile` with `email: 'apwokaeliza@gmail.com'` and `email_verified: false`.
3. **Stranger Ownership Takeover**: Non-owner verified user attempting to create `/creatorPage/profile` with their own `ownerUid`.
4. **JavaScript URL Injection**: Updating `paystackUrl` to `"javascript:alert(1)"`.
5. **HTTP Downgrade URL**: Updating `paystackUrl` to `"http://paystack.com/pay/daniel"`.
6. **Negative Tip Amount**: Creating a supporter with `amount: -50`.
7. **Zero Goal Division Poisoning**: Updating `goalAmount` to `0`.
8. **Spoofed Created Timestamp**: Creating a supporter with a client-supplied past timestamp instead of `request.time`.
9. **Immutable Owner Swap**: Updating a supporter's `ownerUid` to a different UID.
10. **Oversized Note Exhaustion**: Creating a supporter with a 2,000-character `note`.
11. **Malformed Document ID Poisoning**: Creating `/supporters/bad$id!!` failing `isValidId()`.
12. **Blanket Unfiltered Delete**: Unauthenticated visitor attempting `deleteDoc(doc(db, 'supporters', 'abc123'))`.

All 12 payloads are denied by `DRAFT_firestore.rules` / `firestore.rules`.
