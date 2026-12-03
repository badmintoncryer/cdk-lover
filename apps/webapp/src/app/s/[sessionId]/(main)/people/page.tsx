import { notFound } from 'next/navigation';
import { OrganizerCard, PeopleList } from '@/components/people/PeopleList';
import { getSession, listProfiles } from '@/lib/data';
import { getLang } from '@/lib/identity';

export default async function PeoplePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();
  const [lang, people] = await Promise.all([getLang(), listProfiles(sessionId)]);
  return (
    <div className="space-y-5">
      <OrganizerCard lang={lang} />
      <PeopleList lang={lang} people={people} />
    </div>
  );
}
