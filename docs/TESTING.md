# Testing ChaseLight

Mark each case Pass or Fail on your phone. "Expect" is what should happen.

## Automated checks (Codespace terminal)
```
npm install
npm run typecheck
npm test
npm run build
```
All four must finish without errors. `npm test` runs 76+ checks on the money, date, aging, filter, reminder, validation and CSV logic.

## Accounts
| # | Do this | Expect |
|---|---------|--------|
| A1 | Open the site logged out | Login page |
| A2 | Open `/settings` logged out | Sent to login |
| A3 | Register with email `abc` | Red message under the email field |
| A4 | Register with a 5-character password | "Use at least 8 characters." |
| A5 | Register with two different passwords | "The two passwords do not match." |
| A6 | Register correctly | "Check your email" (or dashboard if confirmation is off) |
| A7 | Tap the email link, then log in | Dashboard. The link opens chaselight.netlify.app, not localhost |
| A8 | Log in with a wrong password | "The email or password is incorrect." |
| A9 | Refresh while logged in | Still logged in |
| A10 | Settings > Log out, then press Back | Login page. Dashboard does not reappear |
| A11 | Forgot password > use the emailed link | "Choose a new password" page. After saving you reach the dashboard |
| A12 | Open the same reset link again | "Link not valid" |
| A13 | Continue with Google (after docs/GOOGLE-LOGIN.md) | Dashboard |
| A14 | Open `/nothing-here` | "Page not found" |

## Invoices
| # | Do this | Expect |
|---|---------|--------|
| I1 | New account, open Dashboard | "No invoices yet" with an Add button. No fake numbers anywhere |
| I2 | Add invoice: Acme, INV-001, 1000, due 7 days ago | Opens its page: "Overdue", 7 days |
| I3 | Add a second invoice with the same number INV-001 | Error under the number: you already have an invoice with this number |
| I4 | Save with an empty client name | Red message, cursor jumps to that field |
| I5 | Amount `12abc`, `0`, `-5`, `1.234` | Each rejected with a message |
| I6 | Due date before invoice date | Rejected |
| I7 | Type `javascript:alert(1)` as payment link | Rejected |
| I8 | Payment link `pay.example.com/x` | Saved as https://pay.example.com/x |
| I9 | Tap the "7 / 14 / 30 days" chips | Due date moves from the invoice date |
| I10 | Edit the invoice and save | Changes show on the invoice page |
| I11 | Type an existing client name on a new invoice | Name is suggested and the email fills in |
| I12 | Delete an invoice | Confirmation sheet, then it disappears from the list |

## Payments
| # | Do this | Expect |
|---|---------|--------|
| P1 | Record a payment of 250 on a 1000 invoice | "Part paid", still owed 750, progress bar 25%, payment in history |
| P2 | Record 800 more | Error: more than still owed |
| P3 | Record 750 | "Paid", owed 0, Send reminder and Record payment buttons disappear |
| P4 | Remove a payment | Balance goes back up |
| P5 | Edit the invoice amount below what is paid | Error |

## Dashboard
| # | Do this | Expect |
|---|---------|--------|
| D1 | Create invoices due: 3 days ago, 10 days ago, 20 days ago, 40 days ago, in 5 days | Overdue count 4. Aging rows show one invoice each in 1-7, 8-14, 15-30, 30+ and Current |
| D2 | Compare Total unpaid with the sum you expect | Matches (paid parts excluded) |
| D3 | Tap an aging row | Invoices page filtered to that group, with a removable chip |
| D4 | Add an invoice in a second currency | Currency chips appear. Totals are separate per currency |
| D5 | Paid this month | Shows payments recorded this calendar month |
| D6 | Follow up today | Most overdue first |

## Reminders
| # | Do this | Expect |
|---|---------|--------|
| R1 | Tap Remind on an overdue invoice | Sheet opens. Tone suggested by how late it is |
| R2 | Switch Friendly / Firm / Final | Text changes. Client name, amount, number, days overdue and payment link are filled in. No `{curly}` leftovers |
| R3 | Edit the text, tap Copy message | Button says "Copied ✓". Paste elsewhere to confirm |
| R4 | Open in email app (client has an email) | Your email app opens with subject and text filled. Nothing is sent until you press send |
| R5 | Share on WhatsApp | WhatsApp opens with the text. You choose the contact |
| R6 | Settings > set business name, then open a reminder | Signed with that name |
| R7 | Part-paid invoice | Message mentions the amount received and what is outstanding |

## Search, filter, sort
| # | Do this | Expect |
|---|---------|--------|
| S1 | Search part of a client name | List narrows. Count updates |
| S2 | Search an invoice number | Finds it |
| S3 | Paid / Unpaid / Overdue chips | Correct lists. Unpaid includes overdue and part paid |
| S4 | Sort by due date and by amount | Order changes both ways |
| S5 | Search for something that does not exist | "No invoices match" with Clear filters |

## Settings
| # | Do this | Expect |
|---|---------|--------|
| T1 | Dark / Light | Theme switches and stays after refresh |
| T2 | Change password (8+ characters) | "Password updated." Log out and log in with it |
| T3 | Export invoices (CSV) | File saved. Opens in a spreadsheet. A client named `=1+1` appears as text, not a formula |

## Privacy (important)
| # | Do this | Expect |
|---|---------|--------|
| X1 | Account A: add an invoice, copy its page address. Log out, log in as account B, open that address | "Invoice not found" |
| X2 | Account B's lists and dashboard | Show none of A's data |
| X3 | Supabase SQL Editor: `select has_table_privilege('anon','public.invoices','select');` | `false` |
| X4 | SQL Editor: `select count(*) from pg_policies where schemaname='public';` | `12` |
| X5 | SQL Editor: `select tablename, rowsecurity from pg_tables where schemaname='public';` | All three tables `true` |

## Phone
| # | Do this | Expect |
|---|---------|--------|
| M1 | Use the whole app at phone width | No sideways scrolling. Bottom tabs and the + button work |
| M2 | Turn the phone sideways | Still usable |
| M3 | Text size set to large in Android settings | Nothing is cut off |

---

# Added in version 1.1

## Database isolation script (the key security test)
| # | Do this | Expect |
|---|---------|--------|
| X6 | Supabase SQL Editor: run `supabase/tests/rls-isolation-test.sql` | Final result `ALL ISOLATION TESTS PASSED`. If a red `TEST FAILED: ...` appears, stop and send it to me |
| X7 | Run `select has_function_privilege('anon','public.delete_my_account()','execute');` | `false` |
| X8 | Run `select proname, prosecdef from pg_proc where pronamespace = 'public'::regnamespace and prosecdef;` | Exactly one row: `delete_my_account` |

## Legal and consent
| # | Do this | Expect |
|---|---------|--------|
| L1 | Open the site in a private tab | Storage notice appears. "OK, got it" hides it and it stays hidden after refresh |
| L2 | Footer links on the login page | Privacy Policy, Terms and Cookies open without logging in |
| L3 | Read the Privacy Policy and Terms | Your address (Sopore 193201, Jammu and Kashmir, India) and your contact email show |
| L4 | Register without ticking the box | Error about being 18+ and accepting the Terms. No account is created |
| L5 | Register with the box ticked | Works. Supabase > Authentication > Users > the user > "User Metadata" shows `terms_accepted_at` |
| L6 | Settings > About and legal | Business details and the three links are there |

## Account deletion
| # | Do this | Expect |
|---|---------|--------|
| Z1 | Make a throwaway account with one invoice and one payment. Settings > Delete my account | A sheet asks you to type DELETE. The red button stays disabled until you type it exactly |
| Z2 | Tap "Download my invoices first" | A CSV is saved |
| Z3 | Type DELETE > Delete everything | You land on the login page with "Your account and all its data have been deleted." |
| Z4 | Log in with the deleted account's details | "The email or password is incorrect." |
| Z5 | Supabase > Authentication > Users and Table Editor | The user and all their clients, invoices and payments are gone |
| Z6 | Your own real account | Still works with all its data |
| Z7 | Delete a Google-sign-in account | Works the same way |

## Security headers
| # | Do this | Expect |
|---|---------|--------|
| H1 | Use the whole app after the update (login, invoices, reminders, settings, Google sign-in) | Everything works. Nothing is blank or unstyled |
| H2 | securityheaders.com scan of your site address | Grade A or better. CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy and Permissions-Policy all present |
| H3 | Open `https://chaselight.netlify.app/nothing/here` | App's "Page not found" (not a Netlify error) |

---

# Added in version 2.0

Everything marked **[automated]** was already run before delivery (see the summary). Everything else needs your phone and accounts.

## Landing page and navigation
| # | Do this | Expect |
|---|---------|--------|
| N1 | Open the site address logged out | Landing page, not the dashboard. Headline "Get paid. Without the awkward follow-ups." |
| N2 | Tap Get Started / Login (header, hero, final section) | Registration / login pages |
| N3 | Phone: tap the menu button, then each link | Menu opens. Product, Features, How It Works, FAQ scroll to their sections. Menu closes |
| N4 | Open each FAQ question | Opens and closes. Answers match what the app really does |
| N5 | Logged in, visit the landing page | Shows "Open dashboard". Never shows your data |
| N6 | Log out, press Back | You are not shown the dashboard |
| N7 | Turn on "Remove animations" in Android accessibility settings | Page is still fully visible and nothing moves **[automated]** |

## Invoices, clients and PDF
| # | Do this | Expect |
|---|---------|--------|
| V1 | New invoice with phone `9876543210` and no default country code | Asks for the country code |
| V2 | Settings > Preferences: default country code `+91`, then repeat V1 | Accepted, saved as `+919876543210` |
| V3 | Add a description and notes. Open the invoice > Download PDF | File saves. Opens in a PDF app. Shows business name, client, number, dates, description, amount, currency, status, paid, balance |
| V4 | Client name in Hindi or Urdu | Prints correctly in the PDF **[automated for Hindi]** |
| V5 | Clients page: edit a client's phone and email | Saved. New invoices for that client pre-fill it |
| V6 | Delete a client who has invoices | Button disabled. After deleting the invoices it works |
| V7 | Invoice for a client you edit in another tab, then save | Clear message instead of a silent failure |

## WhatsApp
| # | Do this | Expect |
|---|---------|--------|
| W1 | Invoice > Send reminder > Send via WhatsApp **[link logic automated]** | WhatsApp opens on that client's chat with the message filled in |
| W2 | Edit the message first | The edited text is what appears in WhatsApp |
| W3 | Client without a phone | Explains, offers "Open WhatsApp and choose a contact" and a link to add the number |
| W4 | Return to ChaseLight after WhatsApp opens | Says it cannot see whether you sent it. Nothing is recorded until you tap "I sent it" |
| W5 | Tap "I sent it" | Follow-up history shows "WhatsApp, marked as sent by you". Dashboard "to follow up" count drops |
| W6 | Three tones | Friendly / Firm / Final text changes. The suggested tone matches how late it is |

## Gmail (needs docs/GMAIL-SETUP.md finished)
| # | Do this | Expect |
|---|---------|--------|
| G1 | Settings > Integrations before connecting | "Not connected". No fake "Connected" **[automated]** |
| G2 | Connect Gmail with a test user | Google consent screen with the unverified-app notice. Afterwards "Connected as ..." |
| G3 | Reminder sheet: Send with Gmail... | Preview shows From, To, Subject and the PDF checkbox. Nothing sent yet **[automated]** |
| G4 | Send now with your own second email as the client | Success message that says Gmail accepted it (not "delivered"). Email arrives with the PDF attached |
| G5 | Gmail's Sent folder | The message is there |
| G6 | Invoice > Follow-up history | "Gmail accepted the message" with time and recipient |
| G7 | Client with no email | Gmail button disabled with an explanation **[automated]** |
| G8 | Disconnect Gmail | Shows Not connected. myaccount.google.com/permissions no longer lists ChaseLight |
| G9 | Revoke access at myaccount.google.com/permissions, then send | "Google no longer allows ChaseLight... connect again". Nothing marked as sent **[server logic automated]** |
| G10 | Send 31 emails in an hour | The 31st is refused with a "wait a little" message **[server logic automated]** |

## Reminders workspace
| # | Do this | Expect |
|---|---------|--------|
| R8 | Reminders page | Four groups with counts: Follow-up required, Overdue, Due today, Upcoming |
| R9 | Record a follow-up (W5) on an overdue invoice | It leaves "Follow-up required" for 7 days but stays in Overdue **[logic automated]** |
| R10 | Download PDF from the reminder sheet | PDF saves |

## Security additions (2.0)
| # | Do this | Expect |
|---|---------|--------|
| S6 | SQL Editor: run `supabase/tests/rls-isolation-test.sql` | `ALL ISOLATION TESTS PASSED` (it now covers follow-ups and Gmail connections too) |
| S7 | `select count(*) from pg_policies where schemaname='public' and tablename in ('follow_ups','gmail_connections');` | `7` |
| S8 | Browser address: `https://chaselight.netlify.app/.netlify/functions/gmail-send` | A short JSON message with an error code, never a page with secrets or stack traces |
| S9 | Delete an account that had Gmail connected | The connection is gone at myaccount.google.com/permissions and all data is deleted |
