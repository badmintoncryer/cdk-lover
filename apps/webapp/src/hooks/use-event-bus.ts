'use client';

import { Amplify } from 'aws-amplify';
import { events } from 'aws-amplify/data';
import { useEffect, useRef } from 'react';
import type { EventBusConfig } from '@/lib/event-bus-config';

let configured: string | undefined;

/** Amplify is configured once per page; the config comes from the server at request time. */
function configure(bus: EventBusConfig) {
  const key = `${bus.endpoint}|${bus.apiKey}`;
  if (configured === key) return;
  Amplify.configure({
    API: {
      Events: {
        endpoint: `${bus.endpoint}/event`,
        region: bus.region,
        defaultAuthMode: 'apiKey',
        apiKey: bus.apiKey,
      },
    },
  });
  configured = key;
}

type UseEventBusProps = {
  bus?: EventBusConfig;
  channelName: string;
  onReceived: (payload: unknown) => void;
};

/** Subscribes to `event-bus/<channelName>`. No-op when the Event API is not configured (local dev). */
export const useEventBus = ({ bus, channelName, onReceived }: UseEventBusProps) => {
  const onReceivedRef = useRef(onReceived);
  useEffect(() => {
    onReceivedRef.current = onReceived;
  }, [onReceived]);

  const endpoint = bus?.endpoint;
  const apiKey = bus?.apiKey;
  const region = bus?.region;

  useEffect(() => {
    if (!endpoint || !apiKey) return;
    configure({ endpoint, apiKey, region: region ?? '' });
    let closed = false;
    const pr = events
      .connect(`event-bus/${channelName}`)
      .then((channel) => {
        if (closed) {
          channel.close();
          return channel;
        }
        channel.subscribe({
          next: (data) => onReceivedRef.current(data),
          error: (err) => console.error('event bus error', err),
        });
        return channel;
      })
      .catch((err) => {
        console.error('event bus connect failed', err);
        return undefined;
      });

    return () => {
      closed = true;
      void pr.then((channel) => channel?.close());
    };
  }, [channelName, endpoint, apiKey, region]);
};
