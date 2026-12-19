import { useEffect, useRef, type ReactNode } from 'react';

/** A bottom sheet on phones and a centred dialog on larger screens. Uses the browser's built-in <dialog>. */
export default function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // tap on the dimmed background
      }}
      className="m-0 mt-auto w-full max-w-none rounded-t-2xl border-0 bg-surface p-0 text-ink backdrop:bg-black/60 md:m-auto md:max-w-lg md:rounded-card"
    >
      {open && (
        <div className="max-h-[88vh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-3">
            <h2 id="sheet-title" className="text-lg">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 -mt-1 flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none text-ink-soft hover:bg-paper"
            >
              ×
            </button>
          </div>
          <div className="mt-3">{children}</div>
        </div>
      )}
    </dialog>
  );
}
