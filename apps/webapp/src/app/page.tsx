import { Archive, ArrowRight, Heart } from 'lucide-react';
import Link from 'next/link';
import { SiteFooter } from '@/components/Credit';
import { Logo, SiteHeader } from '@/components/SiteHeader';
import { listSessions } from '@/lib/data';
import { getLang } from '@/lib/identity';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [lang, sessions] = await Promise.all([getLang(), listSessions()]);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <section className="py-10 text-center sm:py-14">
          <h1 className="text-4xl sm:text-5xl">
            <Logo />
          </h1>
          <p className="mt-2 text-xs text-muted-foreground">AWS re:Invent · Community session</p>
        </section>

        <section className="mb-10 rounded-2xl border bg-card p-6 text-center shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-8">
          <Heart aria-hidden className="mx-auto size-7 fill-current text-brand" strokeWidth={0} />
          <h2 className="mt-3 text-2xl font-semibold text-balance sm:text-3xl">{t(lang, 'thanksTitle')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-balance text-muted-foreground">{t(lang, 'thanksBody')}</p>
        </section>

        <h2 className="mb-3 text-sm font-medium text-muted-foreground">{t(lang, 'sessions')}</h2>
        {sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card p-8 text-center text-muted-foreground">
            {t(lang, 'noSessions')}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/s/${s.id}`}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:border-slate-300"
                >
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Archive className="size-3.5" />
                      {t(lang, 'archived')}
                    </span>
                    <div className="mt-2 line-clamp-2 wrap-anywhere font-medium">{s.title}</div>
                  </div>
                  <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
