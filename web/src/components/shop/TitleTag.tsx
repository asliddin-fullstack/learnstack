'use client';
import { getShopItem } from '@learnstack/content/shop.js';
import { useI18n } from '@/i18n/I18nProvider';

/** An equipped shop title, shown under the learner's name. */
export function TitleTag({ id, className = '' }: { id: string; className?: string }) {
  const { locale } = useI18n();
  const item = getShopItem(id);
  if (!item || item.kind !== 'title') return null;
  return <span className={`font-mono text-accent ${className}`}>« {item.name[locale]} »</span>;
}
