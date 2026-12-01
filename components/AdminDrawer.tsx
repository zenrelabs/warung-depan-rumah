"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type AdminDrawerProps = {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  header: React.ReactNode;
  children: React.ReactNode;
  footer: React.ReactNode;
};

export default function AdminDrawer({
  open,
  onClose,
  returnFocusRef,
  header,
  children,
  footer,
}: AdminDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (open) {
        onClose();
      }
    }
  }, [pathname, open, onClose]);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      returnFocusRef?.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open, returnFocusRef]);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current) {
      dialogRef.current?.close();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Menu navigasi"
      onClose={onClose}
      onClick={handleBackdropClick}
      className="admin-drawer-dialog text-[var(--walnut)]"
    >
      <div className="admin-drawer-panel flex flex-col gap-4 pt-3 pr-3">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--line)]">
          <div className="min-w-0 flex-1">{header}</div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Tutup menu"
            className="flex items-center justify-center h-11 w-11 shrink-0 rounded-lg border border-[var(--line)] bg-[var(--white)] text-[var(--walnut)] hover:bg-[var(--cream-alt)]"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav className="flex flex-col gap-2">{children}</nav>

        <div className="border-t border-[var(--line)] pt-3 mt-auto">{footer}</div>
      </div>
    </dialog>
  );
}
