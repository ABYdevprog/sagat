## 2026-10-28T21:53:09Z

You are challenger_m2_1, an Adversarial Challenger Agent for Milestone 2.
Working Directory: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\challenger_m2_1
Project Root: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat
Original Request Path: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\ORIGINAL_REQUEST.md
Master Project Specification: C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\PROJECT.md

You MUST read ORIGINAL_REQUEST.md and PROJECT.md before testing.

Your mission:
Empirically challenge and stress-test the Milestone 2 REST API endpoints:
1. Write a test harness in your working directory to challenge:
   - Race conditions during checkout: concurrent checkout requests against a watch with `stockCount = 1`. Verify that exactly one succeeds and the other receives HTTP 409 Conflict without overselling.
   - RBAC security violations: unauthenticated requests and non-admin customer requests against `/api/admin/*` endpoints must strictly return 401 and 403 respectively.
   - Order cancellation: cancelling an order must restore the watch inventory count atomically.
   - Duplicate review prevention: submitting a second review for the same (userId, watchId) must be rejected.
2. Execute your challenge harness and state your explicit verdict: `APPROVE` or `CHALLENGE_FAILED`.
Deliver your report to `C:\Users\User\OneDrive\Masaüstü\Projeler\sagat\.agents\teamwork\challenger_m2_1\handoff.md`. Send a message when complete.
