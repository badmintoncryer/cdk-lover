'use client';

import { ThumbsUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';
import { toggleVote } from '@/app/actions';
import { cn } from '@/lib/utils';

/**
 * +1 on a screen note, for attendees who opened the screen on their own phone or laptop. Same rule
 * as the board: anyone viewing an open session can +1 once per note and take it back.
 */
export function ScreenVote({
  sessionId,
  opinionId,
  votes,
  voted,
  canVote,
  label,
}: {
  sessionId: string;
  opinionId: string;
  votes: number;
  voted: boolean;
  canVote: boolean;
  label: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [vote, setVote] = useOptimistic({ voted, count: votes });

  // A closed session keeps the old look: a count only, and nothing for a note without votes.
  if (!canVote) {
    if (vote.count === 0) return null;
    return (
      <span className="float-right ml-[0.5em] inline-flex items-center gap-[0.2em] font-medium text-slate-700 tabular-nums">
        <ThumbsUp className="size-[0.8em] text-slate-500" />
        {vote.count}
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={vote.voted}
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setVote((v) => ({ voted: !v.voted, count: v.count + (v.voted ? -1 : 1) }));
          await toggleVote(sessionId, opinionId);
          router.refresh();
        })
      }
      className={cn(
        'float-right ml-[0.5em] -mr-[0.25em] inline-flex items-center gap-[0.2em] rounded-[0.35em] px-[0.25em] font-medium tabular-nums transition-colors',
        vote.voted ? 'bg-primary text-primary-foreground' : 'text-slate-700 hover:bg-slate-900/8',
        // An unvoted note shows a faint thumb so the projector stays quiet.
        !vote.voted && vote.count === 0 && 'text-slate-400',
      )}
    >
      <ThumbsUp className={cn('size-[0.8em]', !vote.voted && 'text-slate-500', vote.count === 0 && 'text-slate-400')} />
      {vote.count > 0 && vote.count}
    </button>
  );
}
