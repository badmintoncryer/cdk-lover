'use client';

import { Languages, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import type { OpinionView } from '@/lib/data';
import { categoryLabel, t, type Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { CATEGORY_STYLE } from './categories';

export function displayText(o: Pick<OpinionView, 'body' | 'bodyEn' | 'bodyJa'>, lang: Lang) {
  return lang === 'ja' ? o.bodyJa : o.bodyEn;
}

export function OpinionCard({ o, lang }: { o: OpinionView; lang: Lang }) {
  const [showOriginal, setShowOriginal] = useState(false);
  // A post saved untranslated (model error or budget exhausted) shows its original text: no label.
  const translated = o.sourceLang !== lang && displayText(o, lang) !== o.body;
  const text = showOriginal ? o.body : displayText(o, lang);

  return (
    <article
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-xl border border-t-4 p-4 pb-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)]',
        CATEGORY_STYLE[o.category],
      )}
    >
      <div className="text-xs font-medium text-slate-600">{categoryLabel(lang, o.category)}</div>
      <p className="whitespace-pre-wrap wrap-anywhere text-[15px] leading-relaxed text-slate-900">{text}</p>
      <div className="mt-auto flex items-center gap-1 pt-1">
        <span
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-900/10 bg-white/70 px-2.5 text-sm font-medium text-slate-700"
          aria-label={`+1 ${o.votes}`}
        >
          <ThumbsUp className="size-3.5" />
          <span className="tabular-nums">{o.votes}</span>
        </span>
        {translated && (
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-slate-500 transition-colors hover:bg-white/70 hover:text-slate-800"
            onClick={() => setShowOriginal((v) => !v)}
            title={showOriginal ? t(lang, 'showTranslation') : t(lang, 'showOriginal')}
          >
            <Languages className="size-3.5" />
            {showOriginal ? t(lang, 'showTranslation') : `${t(lang, 'autoTranslated')} · ${t(lang, 'showOriginal')}`}
          </button>
        )}
      </div>
    </article>
  );
}
