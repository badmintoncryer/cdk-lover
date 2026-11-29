'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { useEventBus } from '@/hooks/use-event-bus';
import type { EventBusConfig } from '@/lib/event-bus-config';

/**
 * Re-renders the server components when anything in the session changes. WebSocket events give
 * near-instant updates; the interval poll covers dropped connections on venue Wi-Fi.
 */
export function LiveRefresh({
  sessionId,
  bus,
  pollMs = 10_000,
}: {
  sessionId: string;
  bus?: EventBusConfig;
  pollMs?: number;
}) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Throttle, not debounce: a steady stream of +1s in the room would keep resetting a debounce and
  // starve the board until the next poll. This refetches at most once per burst window, which also
  // bounds the Lambda renders each open board causes. The random delay spreads the room's boards
  // over the window: with a fixed delay every phone refetches in the same instant, and each request
  // that finds no warm Lambda instance pays a cold start.
  const refresh = useCallback(() => {
    if (timer.current) return;
    timer.current = setTimeout(
      () => {
        timer.current = undefined;
        router.refresh();
      },
      500 + Math.random() * 1500,
    );
  }, [router]);

  useEventBus({ bus, channelName: `public/session-${sessionId}`, onReceived: refresh });

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, pollMs);
    const onVisible = () => document.visibilityState === 'visible' && router.refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [router, pollMs]);

  return null;
}
