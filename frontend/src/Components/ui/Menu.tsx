import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PHONE_QUERY, useMediaQuery } from '../../hooks';
import './ui.css';

interface MenuProps {
  /** Renders the trigger; call `toggle` from its onClick. */
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
  /** Heading shown when the menu opens as a bottom sheet on phones. */
  sheetTitle?: string;
}

/**
 * A click-to-open dropdown that closes on outside click / Escape.
 * On phones it opens as a bottom action sheet instead: within thumb reach and never clipped by the screen edge.
 */
export default function Menu({ trigger, children, align = 'right', className = '', sheetTitle }: MenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const asSheet = useMediaQuery(PHONE_QUERY);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const target = e.target as Node;
      if (ref.current?.contains(target) || sheetRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // The page behind a sheet shouldn't scroll.
  useEffect(() => {
    if (!open || !asSheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open, asSheet]);

  // Move focus into the sheet so screen readers and keyboards land on the choices.
  useEffect(() => {
    if (open && asSheet) sheetRef.current?.querySelector<HTMLElement>('button, a')?.focus({ preventScroll: true });
  }, [open, asSheet]);

  const close = () => setOpen(false);

  return (
    <div className={`menuRoot ${className}`} ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && !asSheet && (
        <div className={`menu menu-${align}`} role="menu">
          {children(close)}
        </div>
      )}
      {open && asSheet && createPortal(
        <div className="sheetBackdrop" onClick={close}>
          <div
            className="menu menuSheet"
            role="menu"
            aria-label={sheetTitle}
            ref={sheetRef}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheetHandle" aria-hidden="true" />
            {sheetTitle && <div className="sheetTitle">{sheetTitle}</div>}
            {children(close)}
            <div className="menuDivider" />
            <button className="menuItem sheetCancel" onClick={close}>Cancel</button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
