import { Archive } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Board } from '@/components/board/Board';
import { getSession, listOpinions } from '@/lib/data';
import { getLang } from '@/lib/identity';
import { t } from '@/lib/i18n';

export default async function BoardPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();
  const [lang, opinions] = await Promise.all([getLang(), listOpinions(sessionId)]);
  return (
    <div className="space-y-5">
      <p className="flex items-center gap-2 rounded-xl border bg-secondary px-4 py-3 text-sm text-secondary-foreground">
        <Archive className="size-4 shrink-0" />
        {t(lang, 'archivedNotice')}
      </p>
      <Board lang={lang} opinions={opinions} />
    </div>
  );
}
