'use client';

import { useEffect } from 'react';

/**
 * 🛡️ NIKAH QUBOOL PRIVACY GUARD (Layer 2)
 * Blocks right-click context menus, copy/cut/paste, image drag-save,
 * View-Source, Save-Page, and DevTools keyboard shortcuts across the website,
 * while keeping normal typing & mobile SMS OTP autofill 100% smooth.
 */
export default function PrivacyGuard() {
  useEffect(() => {
    const blockEvent = (e: Event) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Block F12 (DevTools)
      if (e.key === 'F12' || e.keyCode === 123) {
        e.preventDefault();
        return false;
      }

      // Block DevTools combos: Ctrl+Shift+I / J / C / K and Cmd+Option+I / J / C / U
      if (
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key))
      ) {
        e.preventDefault();
        return false;
      }

      // Block View Source (Ctrl/Cmd+U), Save Page (Ctrl/Cmd+S), Print (Ctrl/Cmd+P)
      if (ctrlOrMeta && ['u', 's', 'p'].includes(key)) {
        e.preventDefault();
        return false;
      }

      // Block Copy / Cut / Paste / Select All shortcuts
      if (ctrlOrMeta && ['c', 'x', 'v', 'a'].includes(key)) {
        e.preventDefault();
        return false;
      }
    };

    document.addEventListener('contextmenu', blockEvent, { capture: true });
    document.addEventListener('copy', blockEvent, { capture: true });
    document.addEventListener('cut', blockEvent, { capture: true });
    document.addEventListener('paste', blockEvent, { capture: true });
    document.addEventListener('dragstart', blockEvent, { capture: true });
    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', blockEvent, { capture: true });
      document.removeEventListener('copy', blockEvent, { capture: true });
      document.removeEventListener('cut', blockEvent, { capture: true });
      document.removeEventListener('paste', blockEvent, { capture: true });
      document.removeEventListener('dragstart', blockEvent, { capture: true });
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  return null;
}
