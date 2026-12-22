import { useEffect, useRef } from 'react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Accessible native <dialog> wrapper following Modern Web Guidance:
 * uses showModal() for built-in top-layer, inert background, focus return,
 * and Esc dismissal—no manual focus trap or redundant ARIA dialog roles.
 */
export function NativeDialog({
  open,
  onClose,
  titleId,
  className = '',
  children,
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open) onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`dd-dialog ${className}`.trim()}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {children}
    </dialog>
  );
}
