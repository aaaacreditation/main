"use client";

import { useState } from "react";
import { CONTACT } from "@/lib/facts";

/**
 * Copies the address the documents go to. A mailto link does nothing on a
 * computer without a mail app (client feedback, Nov 2026), so the address is
 * always shown in full with this beside it.
 */
export default function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked: the address stays visible and selectable.
    }
  };
  return (
    <button type="button" className="ax-btn ax-btn-ghost-navy sm" onClick={copy} aria-live="polite">
      {copied ? "Address copied" : "Copy address"}
    </button>
  );
}
