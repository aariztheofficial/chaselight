import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';
import { finishGmailConnect } from '../lib/gmail';

/** Google sends the person back here after they allow (or refuse) Gmail access. */
export default function GmailCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = params.get('code');
    const state = params.get('state');
    if (params.get('error') || !code || !state) {
      setError(params.get('error') === 'access_denied' ? 'You chose not to connect Gmail. Nothing was changed.' : 'Google did not complete the connection. Please try again.');
      return;
    }
    finishGmailConnect(code, state)
      .then((r) => {
        toast.show(`Gmail connected: ${r.email}`);
        navigate('/settings#integrations', { replace: true });
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!error) return <Spinner label="Connecting your Gmail" />;
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl">Gmail was not connected</h1>
      <Alert tone="error">{error}</Alert>
      <Link to="/settings#integrations" className="btn-primary w-full">Back to Settings</Link>
    </div>
  );
}
