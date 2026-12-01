import type { Lang } from '@/lib/i18n';
import { t } from '@/lib/i18n';

/** Photos in public/sessions/, keyed by session id. Static, so adding one is a commit + deploy. */
const PHOTOS: Record<string, { src: string; width: number; height: number }> = {
  '1130': { src: '/sessions/1130.jpg', width: 1600, height: 1151 },
};

export function SessionPhoto({ lang, sessionId }: { lang: Lang; sessionId: string }) {
  const photo = PHOTOS[sessionId];
  if (!photo) return null;
  return (
    <a href={photo.src} target="_blank" rel="noopener noreferrer" className="mx-auto block max-w-4xl">
      {/* Plain img: a static file from public/ needs no optimization. */}
      {/* oxlint-disable-next-line nextjs/no-img-element */}
      <img
        src={photo.src}
        alt={t(lang, 'sessionPhotoAlt')}
        width={photo.width}
        height={photo.height}
        className="h-auto w-full rounded-xl border"
      />
    </a>
  );
}
