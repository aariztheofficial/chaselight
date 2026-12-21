import { Link } from 'react-router-dom';
import BusinessDetails from '../../components/BusinessDetails';
import LegalLayout from '../../components/LegalLayout';
import { BUSINESS } from '../../config/business';

export default function Privacy() {
  return (
    <LegalLayout
      title="Privacy Policy" path="/privacy"
      description="How ChaseLight handles your information: what we collect, why, who helps us run the service, how long we keep it, and how to export or delete your data."
    >
      <p>
        ChaseLight helps freelancers and small businesses keep track of unpaid invoices. This policy explains what
        information we handle, why, who helps us run the service, and the choices you have. We have tried to keep it short
        and plain.
      </p>

      <h2>1. Who we are</h2>
      <BusinessDetails />
      <p>In this policy, "we" and "us" mean the operator of ChaseLight at {BUSINESS.siteUrl}.</p>

      <h2>2. What we collect</h2>
      <h3>Account information</h3>
      <ul>
        <li>Your email address.</li>
        <li>Your password, which is stored only as a one-way hash by our authentication provider. We cannot see it.</li>
        <li>If you choose Google sign-in: your email address and basic profile details (such as name and picture) that Google shares with us.</li>
        <li>The date you accepted our Terms and Privacy Policy, and which version.</li>
      </ul>
      <h3>Information you enter</h3>
      <ul>
        <li>Client names and, optionally, client email addresses and phone numbers.</li>
        <li>Invoice numbers, descriptions, amounts, currencies, invoice and due dates, optional payment links and notes.</li>
        <li>Follow-up records: the date, the channel (for example Gmail or WhatsApp), the invoice, and for Gmail the recipient address and subject, so you can see your history.</li>
        <li>Payment records you add (amount, date, note).</li>
        <li>Your optional business name and default currency, used to sign reminders and pre-fill forms.</li>
      </ul>
      <h3>Technical information</h3>
      <ul>
        <li>Our hosting and database providers keep ordinary server logs (for example IP address, browser type and time of request) for security and reliability.</li>
      </ul>
      <h3>What we do not collect</h3>
      <ul>
        <li>No payment card, bank or UPI details. ChaseLight does not process payments.</li>
        <li>No advertising or analytics trackers, and no location tracking.</li>
        <li>We do not read your contacts, files or messages.</li>
      </ul>

      <h2>3. Why we use it</h2>
      <ul>
        <li>To provide the service you asked for: sign you in, store your invoices, and show your totals and reminders.</li>
        <li>To send account emails such as email confirmation and password reset. We do not send marketing emails.</li>
        <li>To keep the service secure, prevent abuse and fix problems.</li>
        <li>To answer your requests and meet legal obligations.</li>
      </ul>
      <p>We do not sell your information and we do not use it for advertising.</p>

      <h2>4. Your clients' information</h2>
      <p>
        When you add a client's name or email, you are responsible for having a proper reason to store it. We keep it only
        to run your account, and we never contact your clients. Reminders are drafts: you copy them or open them in your own
        email or WhatsApp, and you decide whether to send them.
      </p>

      <h2>4A. Gmail and WhatsApp (optional)</h2>
      <p>
        <strong>Gmail.</strong> If you choose Connect Gmail, Google asks you to allow ChaseLight to send email on your behalf. This is send-only
        permission: ChaseLight cannot read, list or delete anything in your mailbox. We store your Gmail address and a refresh token, which is
        encrypted, so that ChaseLight can send the messages you confirm. We send an email only when you press the send button, to the client
        address saved on the invoice. You can disconnect at any time in Settings, or at myaccount.google.com/permissions, and deleting your account
        also disconnects it. ChaseLight's use and transfer of information received from Google APIs will adhere to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
        including the Limited Use requirements. We do not use Gmail data for advertising and we do not sell it.
      </p>
      <p>
        <strong>WhatsApp.</strong> The WhatsApp button opens WhatsApp using a standard click-to-chat link, with the client's phone number and your
        message filled in. The number and message are passed to WhatsApp on your device only when you tap it, and you send the message yourself.
        ChaseLight does not send WhatsApp messages and cannot see whether you did.
      </p>
      <p><strong>Invoice PDFs</strong> are created in your browser. They leave your device only if you attach one to an email you choose to send.</p>

      <h2>5. Who helps us run ChaseLight</h2>
      <p>We use these service providers, who process information on our behalf:</p>
      <ul>
        <li><strong>Supabase</strong>: database and sign-in.</li>
        <li><strong>Netlify</strong>: hosting of the website and the small server functions that handle the Gmail connection.</li>
        <li><strong>Google</strong>: only if you use Google sign-in or connect Gmail, and possibly to deliver account emails if we send them through a Gmail mail server.</li>
      </ul>
      <p>
        These providers may process data in countries other than India. We may share information if the law requires it or to
        protect users and the service.
      </p>

      <h2>6. How long we keep it</h2>
      <p>
        We keep your information while your account exists. When you delete your account (Settings, then Delete account), your
        login and all your clients, invoices and payment records are deleted from our live database straight away. Copies in
        provider backups or logs, if any, are removed on the provider's normal schedule.
      </p>

      <h2>7. Your choices and rights</h2>
      <ul>
        <li><strong>See and download</strong> your data: Settings, then Export invoices (CSV).</li>
        <li><strong>Correct</strong> it: edit any invoice or client in the app.</li>
        <li><strong>Delete</strong> it: Settings, then Delete account.</li>
        <li><strong>Withdraw consent</strong> by deleting your account.</li>
        <li>
          Contact us with any privacy question or request
          {BUSINESS.contactEmail ? (
            <> at <a href={`mailto:${BUSINESS.contactEmail}`}>{BUSINESS.contactEmail}</a></>
          ) : null}
          . You also have the rights given to you by the law that applies to you, including India's Digital Personal Data
          Protection Act, 2023, and you may complain to the relevant authority.
        </li>
      </ul>

      <h2>8. Security</h2>
      <p>
        Connections to ChaseLight use HTTPS. The database is set up so each account can only reach its own records, and
        passwords are stored as hashes. No online service can promise perfect security, so please use a strong, unique
        password and log out on shared devices. If you find a security problem, please tell us using the contact details above.
      </p>

      <h2>9. Cookies and browser storage</h2>
      <p>ChaseLight sets no cookies. It uses browser storage to keep you signed in and remember your theme. Details are in the <Link to="/cookies">Cookie Policy</Link>.</p>

      <h2>10. Children</h2>
      <p>ChaseLight is for adults aged 18 and over. We do not knowingly collect information from children. If you believe a child has an account, contact us and we will delete it.</p>

      <h2>11. Changes</h2>
      <p>If we change this policy in a meaningful way, we will update the date at the top and, where appropriate, tell you in the app.</p>

      <h2>12. Contact</h2>
      <BusinessDetails />
    </LegalLayout>
  );
}
