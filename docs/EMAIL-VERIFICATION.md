# Email Verification — Design (not yet connected)

Status: designed 2026-12-24, intentionally not wired to an email
provider yet. No API key is required until launch.

## Problem
Application approval promotes the guest account whose email matches the
application. Without verification, someone could register an account
with another person's email first and claim their membership.

## Design
1. On register, create a single-use token: 32 random bytes, only its
   SHA-256 hash stored in `email_verification_tokens`, 24-hour expiry.
2. Email the link `https://asadullahalmunib.github.io/ICTclubWEB/verify.html?token=...`
   through the provider (planned: Resend free tier; Turnstile on the
   register/join forms against spam).
3. `POST /api/auth/verify-email { token }` checks hash + expiry +
   unused, sets `users.email_verified_at`, marks the token used.
4. `POST /api/auth/resend-verification` issues a fresh token, rate
   limited (max 3/hour/account), always returns the same response so
   account existence is not revealed.
5. Enforcement switch: Worker env `EMAIL_VERIFICATION_REQUIRED=1`.
   While `0` (current), approval works as before. Once the provider is
   connected and existing accounts are verified, set it to `1`:
   approving an application whose account email is unverified then
   returns 409 (already implemented and tested).

## Schema
Migration `backend/migrations/0002_security.sql` adds
`users.email_verified_at` and `email_verification_tokens`.
