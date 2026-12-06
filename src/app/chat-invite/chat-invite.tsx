"use client";

import { useEffect, useRef, useState } from "react";

const inviteFragment = /^[A-Za-z0-9_-]{32,128}(?:\.1[A-Za-z0-9_-]{64})?$/;

export function ChatInvite() {
  const [link, setLink] = useState<string | null>();
  const opened = useRef(false);

  useEffect(() => {
    function captureInvite() {
      const token = window.location.hash.slice(1);
      if (!token && opened.current) return;
      opened.current = true;
      if (token) window.history.replaceState(window.history.state, "", window.location.pathname);
      setLink(inviteFragment.test(token) ? `topshelf://chat/join#${token}` : null);
    }
    captureInvite();
    window.addEventListener("hashchange", captureInvite);
    return () => window.removeEventListener("hashchange", captureInvite);
  }, []);

  return (
    <section className="mx-auto max-w-[640px] px-6 py-24 text-center sm:py-32">
      <h1 className="font-display text-5xl font-semibold tracking-tight">Chat Securely invite</h1>
      {link === undefined ? <p className="mt-5 text-muted">Reading invite…</p> : link === null ? (
        <p className="mt-5 text-muted">Open the original invite link to join this chat.</p>
      ) : (
        <>
          <p className="mx-auto mt-5 max-w-md text-lg text-muted">
            Open the invite in TopShelf, then sign in or create a OnePeek account to join.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a className="rounded-full bg-ink px-6 py-3 font-semibold text-white" href={link}>Open in TopShelf</a>
            <a className="rounded-full border border-line px-6 py-3 font-semibold" href="/download" target="_blank" rel="noreferrer">
              Download TopShelf for Mac
            </a>
          </div>
          <p className="mt-5 text-sm text-muted">After installing, return to this tab and choose Open in TopShelf.</p>
        </>
      )}
    </section>
  );
}
