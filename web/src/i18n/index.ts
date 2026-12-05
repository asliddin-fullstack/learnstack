import type { Locale } from './config';
import { en, type Dict } from './en';
import { ru } from './ru';
import { uz } from './uz';

export const DICTS: Record<Locale, Dict> = { en, ru, uz };
export type { Dict };
