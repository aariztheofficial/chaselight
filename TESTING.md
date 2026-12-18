# Testing ChaseLight

Mark each case Pass/Fail on your phone. Stage 2 covers accounts only.

## Stage 2: accounts
| # | Do this | Expect |
|---|---------|--------|
| A1 | Open the app while logged out | You land on the Log in page |
| A2 | Open `/settings` while logged out | You are sent to Log in |
| A3 | Register with an invalid email (`abc`) | Red message under the email field, no request sent |
| A4 | Register with a 5-character password | "Use at least 8 characters." |
| A5 | Register with two different passwords | "The two passwords do not match." |
| A6 | Register with a valid email and password | "Check your email" message (or straight to the dashboard if email confirmation is off) |
| A7 | Tap the confirmation link in the email, then log in | You reach the Dashboard showing your email |
| A8 | Log in with a wrong password | "The email or password is incorrect." |
| A9 | Log out from Settings | You return to Log in; Back button does not show the dashboard |
| A10 | Forgot password with your email | "If an account exists..." message; reset email arrives |
| A11 | Open the reset link on your phone, set a new password | You land on the Dashboard; log out and log in with the new password works |
| A12 | Open the same reset link again | "Link not valid" with a link to request a new one |
| A13 | Refresh the page while logged in | You stay logged in |
| A14 | Visit `/nothing-here` | "Page not found" |
| A15 | Create two accounts. (Data separation is tested in Stage 3 once invoices exist.) | Both can log in |

## Automated checks (run in a Codespace terminal)
```
npm install
npm run typecheck
npm test
npm run build
```
All four should finish without errors.
