'use server';

import { setLangCookie } from '@/lib/identity';
import { isLang } from '@/lib/i18n';

export async function setLang(lang: string) {
  if (isLang(lang)) await setLangCookie(lang);
}
