/** What a browser needs to subscribe to the session channels. The API key is subscribe-only. */
export type EventBusConfig = { endpoint: string; apiKey: string; region: string };

/**
 * Read at request time rather than baked into the client bundle as NEXT_PUBLIC_*: the endpoint and
 * key only exist after the stack is deployed, and the bundle is built before that (at synth).
 */
export function eventBusConfig(): EventBusConfig | undefined {
  const endpoint = process.env.EVENT_HTTP_ENDPOINT;
  const apiKey = process.env.EVENT_API_KEY;
  if (!endpoint || !apiKey) return undefined;
  return { endpoint, apiKey, region: process.env.AWS_REGION ?? '' };
}
