import { useAuth } from '../context/AuthContext';

// Stage 2 placeholder: real totals, overdue amounts and aging arrive in Stages 3 and 4.
export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div>
      <h1 className="text-2xl">Dashboard</h1>
      <div className="card mt-4">
        <p className="font-medium">You are signed in as {user?.email}.</p>
        <p className="mt-1 text-ink-soft">
          Invoice tracking is not built yet, so there is nothing to show here. It arrives in the next stage.
        </p>
      </div>
    </div>
  );
}
