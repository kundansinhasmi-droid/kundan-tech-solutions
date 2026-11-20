# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Identity & Privilege Escalation Guard**: A user profile document at `/users/{userId}` can only be created with `uid == request.auth.uid`. Self-registration may only request role `'customer'` or `'store_owner'`. Role `'super_admin'` is strictly barred on self-creation except for the verified bootstrapped admin email (`kundansinhasmi@gmail.com` with `email_verified == true`), and users can never update their own `role` or `isActive` fields.
2. **Store Ownership & Slug Integrity**: A store at `/stores/{storeId}` cannot be created without `ownerId == request.auth.uid`. Store owners may only update their own store's profile fields and cannot alter `ownerId`, `createdAt`, `isDemo`, or override admin-enforced `status`.
3. **Catalog Relational Integrity**: Categories and products must belong to an existing store whose `ownerId == request.auth.uid`. Public visitors may only read active stores and available products (`isAvailable == true`).
4. **Order Financial & Status Integrity**: Orders at `/orders/{orderId}` can only be created by an authenticated user with `customerId == request.auth.uid`, `orderStatus == 'Pending'`, `paymentStatus == 'pending'`, and a reference to an active store whose `ownerId == storeOwnerId`. Customers cannot alter `subtotal`, `total`, `paymentStatus`, or advance `orderStatus` (only cancel while `Pending`). Store owners can update order/payment status for their own stores until a terminal state (`Delivered` or `Cancelled`) is reached.
5. **PII Isolation**: User profiles (`/users/{userId}`), orders (`/orders/{orderId}`), and store customer directory records (`/customers/{customerId}`) are strictly unreadable by unrelated users.
6. **Boundary & Temporal Integrity**: All string lengths, numeric ranges, array sizes (`images <= 5`, `items` `1..50`), document IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`) are enforced in security rules.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Self-Assigned Super Admin on Register**: `setDoc(doc(db, 'users', uid), { ..., role: 'super_admin' })` by non-admin user.
2. **Role Escalation via Profile Update**: `updateDoc(doc(db, 'users', uid), { role: 'super_admin' })` by existing customer or store owner.
3. **Shadow Ghost Field Injection**: `setDoc(doc(db, 'stores', storeId), { ..., isVerifiedPlatformPartner: true })`.
4. **Cross-Tenant Store Hijack**: Store owner B calls `updateDoc(doc(db, 'stores', storeAId), { storeName: 'Hijacked' })`.
5. **Unverified Admin Email Spoof**: Request with `auth.token.email == 'kundansinhasmi@gmail.com'` and `auth.token.email_verified == false` attempting to list `/users`.
6. **PII Blanket Read**: Signed-in customer calling `getDocs(collection(db, 'users'))` or `getDoc(doc(db, 'users', otherUid))`.
7. **Orphan Product Creation**: Creating a product referencing a nonexistent `storeId` or another merchant's `storeId`.
8. **Order Status Bypass on Create**: Customer creating an order with `orderStatus: 'Delivered'` or `paymentStatus: 'paid'`.
9. **Customer Order Total Tampering**: Customer updating `total: 1` on an existing order.
10. **Terminal State Resurrection**: Store owner modifying `orderStatus` back to `'Pending'` after an order reached `'Delivered'`.
11. **ID Poisoning / Denial of Wallet**: Creating a document at `/products/{1500_char_id}` or injecting a 50KB description string or 100-item `images` array.
12. **Client-Trusted Query Scraping**: Unfiltered `getDocs(collection(db, 'orders'))` by a non-admin user without `where('customerId', '==', uid)` or `where('storeOwnerId', '==', uid)`.
