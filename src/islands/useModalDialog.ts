import { useEffect, useRef } from "react";

/**
 * Keeps a native <dialog> in sync with React state: opens it as a modal (top layer, focus trap,
 * Escape to close) and locks page scroll while it is open. Nested dialogs restore the previous
 * overflow value in reverse order, so closing the inner one keeps the outer lock.
 */
export function useModalDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return ref;
}
