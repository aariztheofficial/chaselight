import { Link } from 'react-router-dom';
import BusinessDetails from '../../components/BusinessDetails';
import LegalLayout from '../../components/LegalLayout';
import { BUSINESS } from '../../config/business';

export default function Terms() {
  return (
    <LegalLayout
      title="Terms and Conditions" path="/terms"
      description="The terms for using ChaseLight, the free invoice tracker and payment reminder tool: your account, your data, acceptable use, integrations and governing law."
    >
      <p>
        These terms are the agreement between you and the operator of ChaseLight ({BUSINESS.siteUrl}). By creating an account or
        using ChaseLight you agree to them. If you do not agree, please do not use the service.
      </p>

      <h2>1. What ChaseLight is</h2>
      <p>
        ChaseLight is a tool for recording invoices you have issued, tracking what is unpaid or overdue, and preparing
        reminder messages. It is a record-keeping aid.
      </p>
      <ul>
        <li>It does not issue legally valid invoices, process or hold money, or collect payments for you.</li>
        <li>It does not send messages on your behalf. Reminders are drafts that you copy or open in your own apps and send yourself.</li>
        <li>It is not accounting, tax or legal advice. You are responsible for your own invoices, taxes and dealings with your clients.</li>
      </ul>

      <h2>2. Who can use it</h2>
      <p>You must be at least 18 years old and able to enter into a binding agreement. You must give accurate sign-up information.</p>

      <h2>3. Your account</h2>
      <p>
        You are responsible for keeping your password and email account secure and for activity under your account. Tell us
        promptly if you think someone else has accessed it.
      </p>

      <h2>4. Your data</h2>
      <p>
        You own the information you enter. You give us permission to store and process it only to run ChaseLight for you, as
        described in the <Link to="/privacy">Privacy Policy</Link>. You confirm that you have the right to store the client
        details you enter.
      </p>

      <h2>4A. Integrations and messages you send</h2>
      <p>
        Gmail and WhatsApp features are optional. You decide what is sent and to whom, and you are responsible for the messages you send,
        including having a proper reason to contact the person. ChaseLight prepares messages and opens or uses those services only when you
        press the button. Google and WhatsApp have their own terms, which apply when you use them. Some features, such as the Gmail
        connection, may be in early access and can change or pause while reviews or updates are completed.
      </p>

      <h2>5. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>break the law or store unlawful content;</li>
        <li>try to access another person's account or data, or probe, attack or overload the service;</li>
        <li>use ChaseLight to harass or send spam to anyone;</li>
        <li>copy, resell or reverse-engineer the service except as the law allows.</li>
      </ul>
      <p>We may suspend or remove accounts that break these rules or put the service or other users at risk.</p>

      <h2>6. Price, payments and refunds</h2>
      <p>
        ChaseLight is currently free. There are no hidden fees and we do not take any payment from you. Because nothing is
        charged, there is nothing to refund. If we ever introduce paid plans, we will show the price clearly before you pay,
        and you will not be charged for anything you did not choose.
      </p>

      <h2>7. Availability and changes</h2>
      <p>
        We work to keep ChaseLight running, but we do not promise it will always be available or error-free. We may change,
        add or remove features. Please export your data (Settings, then Export invoices) if you need your own copy.
      </p>

      <h2>8. Ending your use</h2>
      <p>
        You can stop at any time and delete your account in Settings. Deleting removes your login and all your records. We may
        end or limit your access if you break these terms.
      </p>

      <h2>9. Our responsibility</h2>
      <p>
        ChaseLight is provided "as is". To the fullest extent the law allows, we are not liable for indirect or
        consequential losses, lost profits, lost data or unpaid invoices, and our total liability for any claim is limited to
        the amount you paid us for the service, which is currently nothing. Nothing in these terms limits any right or
        liability that cannot lawfully be limited.
      </p>

      <h2>10. Governing law</h2>
      <p>These terms are governed by the laws of India. Disputes will be handled by the competent courts in Jammu and Kashmir, India.</p>

      <h2>11. Changes to these terms</h2>
      <p>We may update these terms. If a change is meaningful, we will update the date above and tell you in the app. Using ChaseLight after a change means you accept it.</p>

      <h2>12. Contact</h2>
      <BusinessDetails />
    </LegalLayout>
  );
}
