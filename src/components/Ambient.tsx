/** Soft orange lighting behind the app. Transform-only animation, so it stays smooth on low-end phones. */
export default function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient-grid" />
    </div>
  );
}
