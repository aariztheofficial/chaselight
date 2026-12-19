import AuthShell from '../components/AuthShell';

export default function SetupNeeded() {
  return (
    <AuthShell title="Connect your database" subtitle="ChaseLight cannot find its Supabase settings.">
      <div className="card text-sm text-ink-soft">
        <p>Add these two environment variables, then redeploy:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><code>VITE_SUPABASE_URL</code></li>
          <li><code>VITE_SUPABASE_ANON_KEY</code></li>
        </ul>
        <p className="mt-3">Steps are in docs/SETUP-ANDROID.md.</p>
      </div>
    </AuthShell>
  );
}
