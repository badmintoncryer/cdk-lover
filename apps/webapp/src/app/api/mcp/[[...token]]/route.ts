/** The event is over and the site is an archive; AI clients still configured with a token get a clear answer. */
const gone = () =>
  Response.json(
    {
      jsonrpc: '2.0',
      error: { code: -32001, message: 'CDK Lovers has ended; the site is now a read-only archive' },
      id: null,
    },
    { status: 410 },
  );

export const GET = gone;
export const POST = gone;
export const DELETE = gone;
