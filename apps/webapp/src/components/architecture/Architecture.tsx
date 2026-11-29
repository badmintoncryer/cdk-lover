import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Database,
  Github,
  Globe,
  KeyRound,
  Monitor,
  Network,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const REPO_URL = 'https://github.com/badmintoncryer/cdk-lover';

// Kept here instead of lib/i18n.ts: nothing else uses these strings.
const copy = {
  en: {
    title: 'How this site is built',
    lead: 'A serverless Next.js app on AWS, deployed with the AWS CDK. No servers or VPC to keep running, so it costs about $1.20 a month while nobody is using it.',
    clients: 'You',
    browser: 'Browser',
    browserSub: 'Board, People, your phone',
    projector: 'Screen',
    projectorSub: 'Projector or a phone held sideways',
    ai: 'AI assistant',
    aiSub: 'Claude, Kiro, Codex over MCP',
    edge: 'Edge',
    route53Sub: 'Custom domain',
    acmSub: 'Certificate (us-east-1 stack)',
    cloudfrontSub: 'Caches /_next/static, signs requests to the origin with OAC',
    app: 'App',
    webFunction: 'Lambda Web Function',
    webFunctionSub: 'Next.js App Router (standalone). Pages, Server Actions and /api/mcp in one function',
    webFunctionNote: 'One environment serves many requests at once, so a room of 30+ people is not throttled',
    data: 'Data & AI',
    dsqlSub: 'Posts, votes, profiles (Drizzle ORM)',
    bedrockSub: 'Nova Lite translates JA↔EN, Nova Pro writes the summary',
    appsyncSub: 'Pushes updates to every board and screen',
    secretsSub: 'Admin password, signing key, MCP admin token',
    https: 'HTTPS',
    sigv4: 'OAC · SigV4',
    realtimeTitle: 'Realtime updates',
    realtime: [
      'The function publishes an event with IAM',
      'AppSync Events fans it out over WebSocket',
      'Browsers subscribe with a subscribe-only API key',
    ],
    realtimeNote: 'Every page also polls, so a flaky venue Wi-Fi only delays an update.',
    flowTitle: 'What happens when you post',
    flow: [
      'Your browser sends the post to a Server Action (only after you entered the passphrase).',
      'Bedrock translates it, so it shows up in both Japanese and English.',
      'It is saved in Aurora DSQL.',
      'AppSync Events tells every open board and screen to refresh.',
    ],
    cdkTitle: 'CDK highlights',
    cdk: [
      {
        title: 'Two stacks, two regions',
        body: 'CdkLoverStack runs in us-west-2. CdkLoverUsEast1Stack issues the ACM certificate CloudFront needs, passed over with crossRegionReferences.',
      },
      {
        title: 'Web Functions with L1 constructs',
        body: 'CfnWebFunction, CfnWebFunctionRevision and CfnWebFunctionEndpoint. There is no L2 yet. CloudFront reaches the IAM-auth endpoint through an OAC with origin type lambda.',
      },
      {
        title: 'Checks at synth time',
        body: 'cdk-preflight stops templates that are known to fail mid-deploy. cfn-idle-cost reports the zero-traffic monthly cost and fails synth above the budget.',
      },
      {
        title: 'Migrations at deploy time',
        body: 'A Trigger runs a Lambda that applies Drizzle migrations to DSQL, one DDL per transaction.',
      },
    ],
    privacyTitle: 'Anonymous by design',
    privacy:
      'There is no login. A random browser ID is hashed with a different key for posts, votes and profiles, so they cannot be linked to each other.',
    source: 'Source code on GitHub',
  },
  ja: {
    title: 'このサイトの構成',
    lead: 'AWS CDK でデプロイした、サーバーレスの Next.js アプリです。常時動くサーバーや VPC はなく、誰も使っていないときのコストは月 1.2 ドルほどです。',
    clients: '利用者',
    browser: 'ブラウザ',
    browserSub: 'ボード・参加者一覧・各自のスマホ',
    projector: 'スクリーン',
    projectorSub: 'プロジェクターや横向きのスマホ',
    ai: 'AI アシスタント',
    aiSub: 'Claude・Kiro・Codex から MCP で',
    edge: 'エッジ',
    route53Sub: '独自ドメイン',
    acmSub: '証明書（us-east-1 のスタック）',
    cloudfrontSub: '/_next/static をキャッシュ。オリジンへは OAC で署名',
    app: 'アプリ',
    webFunction: 'Lambda Web Function',
    webFunctionSub: 'Next.js App Router（standalone）。画面・Server Actions・/api/mcp を 1 つの関数で',
    webFunctionNote:
      '1 つの環境が同時に多くのリクエストをさばくので、30 人以上が一斉に使ってもスロットリングされません',
    data: 'データ・AI',
    dsqlSub: '意見・+1・プロフィール（Drizzle ORM）',
    bedrockSub: 'Nova Lite で日英翻訳、Nova Pro で AI まとめ',
    appsyncSub: 'すべてのボードとスクリーンに更新を配信',
    secretsSub: '管理者パスワード・署名鍵・MCP 管理者トークン',
    https: 'HTTPS',
    sigv4: 'OAC · SigV4',
    realtimeTitle: 'リアルタイム更新',
    realtime: [
      '関数が IAM でイベントを発行',
      'AppSync Events が WebSocket で配信',
      'ブラウザは購読専用の API キーで受信',
    ],
    realtimeNote: 'どの画面もポーリングもしているので、会場の Wi-Fi が不安定でも反映が遅れるだけです。',
    flowTitle: '投稿すると何が起きるか',
    flow: [
      'ブラウザから Server Action に投稿を送ります（パスフレーズ入力後のみ）。',
      'Bedrock が翻訳し、日本語と英語の両方で表示できるようにします。',
      'Aurora DSQL に保存します。',
      'AppSync Events で、開いているすべてのボードとスクリーンに更新を知らせます。',
    ],
    cdkTitle: 'CDK の見どころ',
    cdk: [
      {
        title: '2 つのスタック、2 つのリージョン',
        body: 'CdkLoverStack は us-west-2。CdkLoverUsEast1Stack が CloudFront 用の ACM 証明書を発行し、crossRegionReferences で受け渡します。',
      },
      {
        title: 'Web Function は L1 で',
        body: 'CfnWebFunction・CfnWebFunctionRevision・CfnWebFunctionEndpoint を使っています（L2 はまだありません）。CloudFront からは origin type lambda の OAC で IAM 認証のエンドポイントを呼びます。',
      },
      {
        title: 'synth 時のチェック',
        body: 'cdk-preflight がデプロイ途中で失敗すると分かっているテンプレートを止め、cfn-idle-cost がアクセスゼロでかかる月額を出して予算超えなら synth を失敗させます。',
      },
      {
        title: 'デプロイ時のマイグレーション',
        body: 'Trigger で Lambda を動かし、Drizzle のマイグレーションを DSQL に流します（1 トランザクション 1 DDL）。',
      },
    ],
    privacyTitle: '匿名のしくみ',
    privacy:
      'ログインはありません。ブラウザごとのランダム ID を、意見・+1・プロフィールで別々の鍵でハッシュするので、互いに紐づけられません。',
    source: 'GitHub のソースコード',
  },
} satisfies Record<Lang, unknown>;

const CARD = 'rounded-xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]';

function Node({
  icon: Icon,
  title,
  sub,
  className,
}: {
  icon: LucideIcon;
  title: string;
  sub: string;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border bg-card p-3', className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}

function Lane({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col gap-2', className)}>
      <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</div>
      {children}
    </div>
  );
}

/** Points down on phones where the lanes stack, right on desktop where they sit side by side. */
function Arrow({ label }: { label?: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-1.5 pt-2 pb-1 text-muted-foreground lg:flex-col lg:pb-0 lg:px-1 lg:pt-7">
      <ArrowDown className="size-4 lg:hidden" />
      <ArrowRight className="hidden size-4 lg:block" />
      {label && <span className="font-mono text-[11px] whitespace-nowrap">{label}</span>}
    </div>
  );
}

function Region({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative mt-3 rounded-xl border border-dashed border-slate-300 p-3 pt-5 lg:mt-0', className)}>
      <span className="absolute -top-2.5 left-3 rounded-full border bg-background px-2 font-mono text-[11px] text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

export function Architecture({ lang }: { lang: Lang }) {
  const c = copy[lang];
  return (
    <div className="space-y-5">
      <section className={cn(CARD, 'p-5 sm:p-6')}>
        <h1 className="text-xl font-semibold tracking-tight">{c.title}</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">{c.lead}</p>

        <div className="mt-6 flex flex-col lg:flex-row lg:items-stretch">
          <Lane label={c.clients} className="lg:max-w-56">
            <Node icon={Smartphone} title={c.browser} sub={c.browserSub} />
            <Node icon={Monitor} title={c.projector} sub={c.projectorSub} />
            <Node icon={Bot} title={c.ai} sub={c.aiSub} />
          </Lane>
          <Arrow label={c.https} />
          <Region label="global" className="lg:max-w-60 lg:flex-1">
            <Lane label={c.edge}>
              <Node icon={Globe} title="Route 53" sub={c.route53Sub} />
              <Node icon={ShieldCheck} title="ACM" sub={c.acmSub} />
              <Node icon={Network} title="CloudFront" sub={c.cloudfrontSub} />
            </Lane>
          </Region>
          <Arrow label={c.sigv4} />
          <Region label="us-west-2 · CdkLoverStack" className="lg:flex-[2.4]">
            <div className="flex flex-col lg:flex-row">
              <Lane label={c.app}>
                <div className="flex flex-1 flex-col rounded-lg border-2 border-brand/60 bg-card p-4">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-lg leading-none font-semibold text-brand-foreground"
                    >
                      λ
                    </span>
                    <div className="text-sm font-semibold">{c.webFunction}</div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{c.webFunctionSub}</p>
                  <ul className="mt-3 space-y-1 font-mono text-[11px] text-secondary-foreground">
                    <li className="rounded bg-secondary px-2 py-1">/s/[id] · /screen · /admin</li>
                    <li className="rounded bg-secondary px-2 py-1">Server Actions</li>
                    <li className="rounded bg-secondary px-2 py-1">/api/mcp (Streamable HTTP)</li>
                  </ul>
                  <p className="mt-auto pt-3 text-xs text-muted-foreground">{c.webFunctionNote}</p>
                </div>
              </Lane>
              <Arrow />
              <Lane label={c.data}>
                <Node icon={Database} title="Aurora DSQL" sub={c.dsqlSub} />
                <Node icon={Sparkles} title="Amazon Bedrock" sub={c.bedrockSub} />
                <Node icon={Radio} title="AppSync Events" sub={c.appsyncSub} className="border-brand/40" />
                <Node icon={KeyRound} title="Secrets Manager" sub={c.secretsSub} />
              </Lane>
            </div>
          </Region>
        </div>

        <div className="mt-5 rounded-lg bg-secondary p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Radio className="size-4 text-brand-ink" />
            {c.realtimeTitle}
          </div>
          <ol className="mt-2 flex flex-col gap-1.5 text-xs text-secondary-foreground sm:flex-row sm:items-center sm:gap-2">
            {c.realtime.map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                {i > 0 && (
                  <ArrowRight aria-hidden className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
                )}
                <span className="rounded-md border bg-card px-2 py-1">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">{c.realtimeNote}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className={cn(CARD, 'p-5')}>
          <h2 className="font-semibold">{c.flowTitle}</h2>
          <ol className="mt-3 space-y-2.5">
            {c.flow.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/12 text-xs font-semibold text-brand-ink">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <h2 className="mt-6 font-semibold">{c.privacyTitle}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{c.privacy}</p>
        </section>

        <section className={cn(CARD, 'p-5')}>
          <h2 className="font-semibold">{c.cdkTitle}</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {c.cdk.map((item) => (
              <div key={item.title} className="rounded-lg border p-3">
                <div className="text-sm font-medium">{item.title}</div>
                <p className="mt-1 text-xs text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm font-medium transition-colors hover:bg-secondary"
          >
            <Github className="size-4" />
            {c.source}
            <ArrowUpRight className="-ml-1 size-3.5 opacity-60" aria-hidden />
          </a>
        </section>
      </div>
    </div>
  );
}
