"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  variant = "primary",
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  };

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          handleClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(92dvw,440px)] rounded-[20px] border border-border-soft bg-white p-6 text-ink shadow-xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 id={titleId} className="font-display text-lg font-bold text-ink">
            {title}
          </h1>
          <p id={descId} className="mt-1 text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup dialog"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-soft text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {children ? <div className="mt-4">{children}</div> : null}

      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          autoFocus={variant === "danger"}
          onClick={handleClose}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-soft bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          autoFocus={variant === "primary"}
          onClick={() => {
            onConfirm();
            handleClose();
          }}
          className={`inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-bold text-white transition-colors ${
            variant === "danger"
              ? "bg-red-700 hover:bg-red-800"
              : "bg-brand-dark hover:bg-[#09367d]"
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
