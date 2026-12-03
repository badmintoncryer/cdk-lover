import { db } from '@repo/db/client';
import { opinions, profiles, sessions, votes } from '@repo/db/schema';
import { asc, count, desc, eq } from 'drizzle-orm';

export type SessionRow = typeof sessions.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;

/** What the browser receives: never the author key. */
export type OpinionView = {
  id: string;
  category: string;
  body: string;
  sourceLang: string;
  bodyEn: string;
  bodyJa: string;
  votes: number;
  createdAt: string;
};

export type ProfileView = Omit<ProfileRow, 'ownerKey' | 'createdAt' | 'updatedAt'>;

export async function listSessions(): Promise<SessionRow[]> {
  return db.select().from(sessions).orderBy(asc(sessions.id));
}

export async function getSession(id: string): Promise<SessionRow | undefined> {
  return db.query.sessions.findFirst({ where: eq(sessions.id, id) });
}

export async function listOpinions(sessionId: string): Promise<OpinionView[]> {
  const [rows, voteCounts] = await Promise.all([
    db.select().from(opinions).where(eq(opinions.sessionId, sessionId)).orderBy(desc(opinions.createdAt)),
    db
      .select({ opinionId: votes.opinionId, n: count() })
      .from(votes)
      .where(eq(votes.sessionId, sessionId))
      .groupBy(votes.opinionId),
  ]);
  const voteMap = new Map(voteCounts.map((v) => [v.opinionId, Number(v.n)]));
  return rows.map((o) => ({
    id: o.id,
    category: o.category,
    body: o.body,
    sourceLang: o.sourceLang,
    bodyEn: o.bodyEn,
    bodyJa: o.bodyJa,
    votes: voteMap.get(o.id) ?? 0,
    createdAt: o.createdAt.toISOString(),
  }));
}

export async function listProfiles(sessionId: string): Promise<ProfileView[]> {
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.sessionId, sessionId))
    .orderBy(asc(profiles.createdAt));
  return rows.map(({ ownerKey: _k, createdAt: _c, updatedAt: _u, ...p }) => p);
}
