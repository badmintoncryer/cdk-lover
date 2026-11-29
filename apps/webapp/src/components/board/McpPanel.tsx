'use client';

import { Bot, Copy } from 'lucide-react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { createMcpToken } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { t, type Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function CopyField({ lang, label, value }: { lang: Lang; label: string; value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t(lang, 'copied'));
    } catch {
      toast.error(t(lang, 'error'));
    }
  };
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 rounded-md border bg-muted px-2 py-1.5 font-mono text-xs break-all whitespace-pre-wrap select-all">
          {value}
        </code>
        <Button type="button" size="sm" variant="outline" onClick={copy} aria-label={t(lang, 'copy')}>
          <Copy className="size-4" />
        </Button>
      </div>
    </div>
  );
}

const CLIENTS = ['claude', 'kiro', 'codex'] as const;
type Client = (typeof CLIENTS)[number];
const CLIENT_NAME: Record<Client, string> = { claude: 'Claude', kiro: 'Kiro', codex: 'Codex' };

/** Per-client setup. The token rides in the URL path, so every client only needs the URL. */
function ClientSetup({ lang, client, url }: { lang: Lang; client: Client; url: string }) {
  if (client === 'kiro') {
    const json = JSON.stringify({ mcpServers: { 'cdk-lovers': { url } } }, null, 2);
    return (
      <>
        <CopyField
          lang={lang}
          label={t(lang, 'mcpKiroCli')}
          value={`kiro-cli mcp add --name cdk-lovers --url "${url}"`}
        />
        <CopyField lang={lang} label={t(lang, 'mcpKiroJson')} value={json} />
      </>
    );
  }
  if (client === 'codex') {
    return (
      <>
        <CopyField lang={lang} label={t(lang, 'mcpCodexCli')} value={`codex mcp add cdk-lovers --url "${url}"`} />
        <CopyField lang={lang} label={t(lang, 'mcpCodexToml')} value={`[mcp_servers.cdk-lovers]\nurl = "${url}"`} />
      </>
    );
  }
  return (
    <>
      <CopyField lang={lang} label={t(lang, 'mcpUrl')} value={url} />
      <CopyField lang={lang} label={t(lang, 'mcpCli')} value={`claude mcp add --transport http cdk-lovers "${url}"`} />
    </>
  );
}

/** Issues a personal MCP token so an AI client can post and read as this browser. */
export function McpPanel({ lang, sessionId }: { lang: Lang; sessionId: string }) {
  const [token, setToken] = useState<string>();
  const [pending, start] = useTransition();
  const [client, setClient] = useState<Client>('claude');

  const issue = () =>
    start(async () => {
      const res = await createMcpToken(sessionId);
      if (!res.ok) return void toast.error(t(lang, 'error'));
      setToken(res.token);
    });

  const base = typeof window === 'undefined' ? '' : `${window.location.origin}/api/mcp`;

  return (
    <Card className="space-y-3 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Bot className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
        <div>
          <h2 className="font-semibold leading-tight">{t(lang, 'mcpTitle')}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t(lang, 'mcpHint')}</p>
        </div>
      </div>
      {token ? (
        <div className="space-y-3">
          <fieldset className="inline-flex rounded-lg border bg-card p-0.5 text-xs">
            {CLIENTS.map((c) => (
              <button
                type="button"
                key={c}
                aria-pressed={client === c}
                onClick={() => setClient(c)}
                className={cn(
                  'h-7 rounded-md px-3 font-medium transition-colors',
                  client === c ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {CLIENT_NAME[c]}
              </button>
            ))}
          </fieldset>
          <ClientSetup lang={lang} client={client} url={`${base}/${token}`} />
          <p className="text-xs text-muted-foreground">{t(lang, 'mcpWarn')}</p>
        </div>
      ) : (
        <Button type="button" variant="outline" onClick={issue} disabled={pending}>
          {t(lang, 'mcpIssue')}
        </Button>
      )}
    </Card>
  );
}
