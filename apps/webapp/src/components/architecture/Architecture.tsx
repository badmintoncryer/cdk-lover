import { ArrowUpRight, Github } from 'lucide-react';
import type { Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const REPO_URL = 'https://github.com/badmintoncryer/cdk-lover';

// Kept here instead of lib/i18n.ts: nothing else uses these strings.
const copy = {
  en: {
    title: 'How this site is built',
    lead: 'A serverless Next.js app on AWS, deployed with the AWS CDK. No servers or VPC to keep running, so it costs about $1.20 a month while nobody is using it.',
    diagramAlt:
      'Architecture diagram: browsers (board, people and screen) and AI assistants reach CloudFront, which calls a Lambda Web Function in us-west-2 that uses Aurora DSQL, Amazon Bedrock, AppSync Events and Secrets Manager.',
    enlarge: 'Open the diagram full size',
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
    diagramAlt:
      '構成図: ブラウザ（ボード・参加者・スクリーン）と AI アシスタントが CloudFront を経由して us-west-2 の Lambda Web Function を呼び、Aurora DSQL・Amazon Bedrock・AppSync Events・Secrets Manager を使う。',
    enlarge: '図を原寸で開く',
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

export function Architecture({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const src = `/architecture-${lang}.svg`;
  return (
    <div className="space-y-5">
      <section className={cn(CARD, 'p-5 sm:p-6')}>
        <h1 className="text-xl font-semibold tracking-tight">{c.title}</h1>
        <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">{c.lead}</p>
        {/* Phones scroll the diagram sideways rather than shrinking its text below readable size. */}
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          className="-mx-5 mt-5 block overflow-x-auto px-5 sm:mx-0 sm:px-0"
        >
          {/* Plain img: a static SVG from public/ needs no optimization. */}
          {/* oxlint-disable-next-line nextjs/no-img-element */}
          <img
            src={src}
            alt={c.diagramAlt}
            width={1200}
            height={565}
            className="h-auto w-full min-w-[720px] rounded-lg border"
          />
        </a>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {c.enlarge}
          <ArrowUpRight className="size-3.5 opacity-60" aria-hidden />
        </a>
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
