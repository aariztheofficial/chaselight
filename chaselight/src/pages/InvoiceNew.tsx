import InvoiceForm from '../components/InvoiceForm';

export default function InvoiceNew() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl md:text-3xl">New invoice</h1>
        <p className="text-ink-soft">Add what you are owed. You can record payments later.</p>
      </div>
      <InvoiceForm />
    </div>
  );
}
