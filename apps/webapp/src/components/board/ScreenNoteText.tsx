'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A screen note's text, clamped to four lines so a few long posts cannot push the rest of the
 * lane off screen. A clamped note can be opened in place to read it all, and closed again.
 */
export function ScreenNoteText({
  children,
  moreLabel,
  lessLabel,
}: {
  children: ReactNode;
  moreLabel: string;
  lessLabel: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    measure();
    // The wall rescales its font to fit, which changes where the text wraps.
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    return () => resize.disconnect();
  }, [expanded]);

  return (
    <>
      <p
        ref={ref}
        data-note-text
        className={cn('leading-snug whitespace-pre-wrap wrap-anywhere', !expanded && 'line-clamp-4')}
      >
        {children}
      </p>
      {(clamped || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="mt-[0.1em] inline-flex items-center gap-[0.15em] text-[0.7em] font-medium text-slate-600 hover:text-slate-900"
        >
          {expanded ? <ChevronUp className="size-[1.1em]" /> : <ChevronDown className="size-[1.1em]" />}
          {expanded ? lessLabel : moreLabel}
        </button>
      )}
    </>
  );
}
