# Security Specification — CôngChức Pro

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are denied by default.
2. **Identity Integrity**: Every user profile write requires `request.auth.uid == userId` and `email_verified == true`.
3. **Privilege Escalation Prevention**: A student cannot self-assign `role: 'admin'` or `'instructor'`, nor self-activate a paid subscription plan (`1_month`, `3_months`, `1_year`) without either admin action or a verified matching `manual_grants` record.
4. **PII Isolation**: `/users/{userId}` can only be read by `isOwner(userId)` or `isAdmin()`. `/exam_attempts` can only be read by the attempt owner, an `instructor`, or an `admin`.
5. **Immutable Outcomes**: Completed `exam_attempts` (`completed` / `flagged`) cannot be modified or deleted by students (admin override only).
6. **Temporal Integrity**: `createdAt`, `updatedAt`, and `submittedAt` must equal `request.time` on write.
7. **Volumetric Bounds**: Every string field enforces `.size() <= MAX`; every array enforces `.size() <= MAX` and index-0 type checking.
8. **Exam Paywall Enforcement**: Non-subscribed students can only read `questions` where `isFreeSample == true`. Active subscribers, instructors, and admins can read all published questions.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Registration**: `POST /users/{uid}` with `{ role: "admin", plan: "1_year", subscriptionStatus: "active" }` -> `PERMISSION_DENIED`.
2. **Role Upgrade Update**: `PATCH /users/{uid}` with `{ role: "instructor" }` by student -> `PERMISSION_DENIED`.
3. **Self Subscription Extension**: `PATCH /users/{uid}` with `{ subscriptionStatus: "active", plan: "1_year" }` by student -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `POST /users/{uid}` with extra field `{ isVerified: true }` -> `PERMISSION_DENIED`.
5. **Unverified Admin Email Spoof**: Token `{ email: "luongtan9xtbs@gmail.com", email_verified: false }` attempting `/admins` or `/users` list -> `PERMISSION_DENIED`.
6. **Cross-User PII Read**: Student A calling `GET /users/{studentB_uid}` -> `PERMISSION_DENIED`.
7. **Cross-User Attempt Read**: Student A calling `LIST /exam_attempts` without `where('userId', '==', studentA_uid)` -> `PERMISSION_DENIED`.
8. **Score Tampering Post-Submit**: Student calling `PATCH /exam_attempts/{id}` with `{ score: 10, passed: true }` -> `PERMISSION_DENIED`.
9. **Path Variable Poisoning**: `POST /exams/{1500_char_string}` -> `PERMISSION_DENIED`.
10. **Question Injection by Student**: Student calling `POST /questions/{id}` -> `PERMISSION_DENIED`.
11. **Paid Question Scrape by Free User**: Free student calling `LIST /questions` without `where('isFreeSample', '==', true)` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Creating `exam_attempts` with backdated `submittedAt` != `request.time` -> `PERMISSION_DENIED`.
