import { ArrowUpRight } from 'lucide-react';
import type { Lang } from '@/lib/i18n';

// Kept here instead of lib/i18n.ts: nothing else uses these strings.
const copy = {
  en: {
    title: 'Architecture',
    lead: "Of course, it's deployed with the AWS CDK!",
    diagramAlt:
      'Architecture diagram: browsers (board, people and screen) and AI agents reach CloudFront, which calls a Lambda Web Function that uses Aurora DSQL, Amazon Bedrock, AppSync Events and Secrets Manager.',
    enlarge: 'Open the diagram full size',
  },
  ja: {
    title: '構成',
    lead: 'もちろん CDK でデプロイされています！',
    diagramAlt:
      '構成図: ブラウザ（ボード・参加者・スクリーン）と AI エージェントが CloudFront を経由して Lambda Web Function を呼び、Aurora DSQL・Amazon Bedrock・AppSync Events・Secrets Manager を使う。',
    enlarge: '図を原寸で開く',
  },
} satisfies Record<Lang, unknown>;

export function Architecture({ lang }: { lang: Lang }) {
  const c = copy[lang];
  const src = `/architecture-${lang}.svg`;
  return (
    <section className="rounded-xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-6">
      <h1 className="text-xl font-semibold tracking-tight">{c.title}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">{c.lead}</p>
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
          height={535}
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
  );
}
