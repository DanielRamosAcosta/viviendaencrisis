"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./ui.module.css";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  pending?: boolean;
  pendingLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal confirmation built on the native <dialog>: focus trap, Escape to close and inert background
 * come from the platform. Focus starts on "Cancel" (safe default) and returns to the opener on close.
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    open,
    title,
    body,
    confirmLabel,
    cancelLabel,
    pending,
    pendingLabel,
    destructive,
    onConfirm,
    onCancel,
  } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open || dialog.open) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
    >
      {open ? (
        <>
          <h2 id={`${id}-title`} className={styles.dialogTitle}>
            {title}
          </h2>
          <p id={`${id}-body`}>{body}</p>
          <div className={styles.actions}>
            <Button
              variant={destructive ? "primary" : "secondary"}
              onClick={onConfirm}
              disabled={pending}
              aria-busy={pending || undefined}
            >
              {pending && pendingLabel ? pendingLabel : confirmLabel}
            </Button>
            <Button ref={cancelRef} variant="outline" onClick={onCancel} disabled={pending}>
              {cancelLabel}
            </Button>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
