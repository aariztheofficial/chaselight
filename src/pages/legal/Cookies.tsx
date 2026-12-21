import { Link } from 'react-router-dom';
import LegalLayout from '../../components/LegalLayout';

export default function Cookies() {
  return (
    <LegalLayout
      title="Cookie Policy" path="/cookies"
      description="ChaseLight sets no cookies and uses no ads or analytics. See the few items kept in your browser storage and how to clear them."
    >
      <p>
        <strong>ChaseLight does not set any cookies, and it uses no advertising, tracking or analytics tools.</strong> It does
        use your browser's local storage, which works in a similar way, for the small items below.
      </p>

      <h2>What is stored on your device</h2>
      <div className="-mx-1 overflow-x-auto" tabIndex={0} role="region" aria-label="Items stored on your device">
      <table className="min-w-[560px]">
        <thead>
          <tr><th>Item</th><th>What it does</th><th>Type</th><th>How long</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Sign-in session (a key starting with "sb-", added by our sign-in provider)</td>
            <td>Keeps you signed in as you move around the app.</td>
            <td>Strictly necessary</td>
            <td>Until you log out. It renews automatically while you use the app.</td>
          </tr>
          <tr>
            <td>cl-theme</td>
            <td>Remembers whether you chose the dark or light theme.</td>
            <td>Preference</td>
            <td>Until you clear your browser data.</td>
          </tr>
          <tr>
            <td>cl-notice</td>
            <td>Remembers that you closed the storage notice.</td>
            <td>Strictly necessary</td>
            <td>Until you clear your browser data.</td>
          </tr>
          <tr>
            <td>cl-gmail-state (temporary, in session storage)</td>
            <td>Protects the Gmail connection while you are at Google's page, so only you can finish it.</td>
            <td>Strictly necessary, only if you connect Gmail</td>
            <td>Until you finish connecting or close the tab.</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>Because nothing here is used for tracking</h2>
      <p>
        Items that are strictly necessary for the service you asked for do not need a consent choice. That is why the notice
        you saw has a single "OK" button rather than accept and reject buttons: rejecting would not change anything. If we
        ever add analytics or anything similar, we will ask for your consent first and update this page.
      </p>

      <h2>Google sign-in</h2>
      <p>
        If you choose "Continue with Google", you leave ChaseLight and use Google's own pages. Google may use its own cookies
        there, under Google's policies.
      </p>

      <h2>Your control</h2>
      <p>
        You can remove these items at any time by logging out and clearing the site data for chaselight.netlify.app in your
        browser settings. You will then need to sign in again. For more about your information, see the{' '}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>
    </LegalLayout>
  );
}
