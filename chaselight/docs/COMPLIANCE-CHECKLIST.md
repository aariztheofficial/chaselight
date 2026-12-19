# Launch compliance checklist

Based on the "19 things to do so your app doesn't get sued" list you shared. This is a practical checklist, **not legal advice**. Laws differ by country and change. Ask a local lawyer to review the Privacy Policy and Terms before you grow.

| # | Item | Status in ChaseLight 1.1 | What you still need to do |
|---|------|--------------------------|---------------------------|
| 1 | Privacy policy | Built: `/privacy`, linked on sign-in pages, Settings and the sign-up box | Set `VITE_CONTACT_EMAIL`. Keep it accurate if you add features |
| 2 | Terms and conditions | Built: `/terms`. Sign-up has an unticked checkbox (18+ and agreement). Acceptance time and version are saved with the account | Same as above |
| 3 | Refund policy | Terms section 6 says the service is free so nothing is refundable | Replace it with a real refund policy if you ever charge |
| 4 | Cookie policy | Built: `/cookies`. ChaseLight sets no cookies. It lists the 3 items kept in browser storage | Update if you add analytics, ads or embeds |
| 5 | Cookie consent banner | A storage notice is shown. It has one button because nothing non-essential exists to accept or reject. A fake "reject" button would be misleading | If you add analytics, replace the notice with a real consent banner and load the tool only after consent |
| 6 | Don't collect unnecessary data | Only email, password hash, what the user types, and optional business name and currency. No card, bank or UPI data, no analytics, no location | Don't add fields you do not need |
| 7 | Check third-party SDKs | Third parties: Supabase (database, sign-in), Netlify (hosting), Google (optional sign-in, optional email sending). No analytics, ad or social SDKs. No external fonts or images (system fonts) | Re-check whenever you add a tool. Name each one in the Privacy Policy |
| 8 | No dark patterns | Checkbox is unticked. Buttons have equal weight. Deleting an account is two taps plus typing DELETE. Log out and export are easy to find | Keep it that way |
| 9 | No hidden fees | Free. Terms say any future price will be shown before payment | |
| 10 | No fake reviews | No reviews or testimonials in the app | Don't add invented ones to your marketing either |
| 11 | Remove unsupported claims | App text avoids claims like "bank-level security" or "guaranteed". The Privacy Policy says no system is perfectly secure | Check your marketing posts and videos for claims you cannot prove |
| 12 | Accessibility alt text | The logo is decorative next to the app name (empty alt). Icons are hidden from screen readers and have text labels. Form fields have labels and error text | Add alt text to any image you add later |
| 13 | Colour contrast | Colours were chosen for readable contrast in both themes. Not measured with a tool | Run Chrome's Lighthouse accessibility check or the axe extension on a laptop or via a web scanner |
| 14 | Keyboard navigation | Standard buttons and links, visible focus ring, "Skip to content" link, native dialogs that trap and restore focus | Test with a Bluetooth keyboard if you have one |
| 15 | Business details | Operator name (from `VITE_LEGAL_NAME`), Sopore 193201, Jammu and Kashmir, India, and your contact email appear in the Privacy Policy, Terms and Settings | Set both variables in Netlify. Add GST or registration numbers later if they apply to you |
| 16 | Age consent | 18+ stated in Terms, Privacy Policy and the sign-up checkbox. No data is knowingly collected from children | If you ever target under-18s you need parental consent flows |
| 17 | Unsubscribe link in emails | Not applicable: ChaseLight sends only account emails (confirm, reset). No marketing emails | If you start a newsletter, every email must have a working unsubscribe link |
| 18 | License fonts and images | Fonts are the phone's own. Icons are inline code. The Google "G" follows Google's sign-in branding. The logo is your artwork | Confirm you have the right to use the logo commercially (if it was made by an image generator, check that tool's terms) |
| 19 | Data deletion request option | In-app: Settings > Delete account. Also by email to your contact address. Both are described in the Privacy Policy | Answer email requests promptly. If someone cannot log in, delete them in Supabase > Authentication > Users |

## India-specific notes
- The Privacy Policy refers to India's Digital Personal Data Protection Act, 2023 in general terms. Rules and duties (for example notices, grievance contacts) are being phased in. Ask a lawyer what applies to you as the service grows.
- Terms say Indian law applies, with the competent courts in Jammu and Kashmir. A lawyer may prefer a more specific court.
