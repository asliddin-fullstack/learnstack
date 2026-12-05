'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { CatalogSummary } from '@/lib/content';

const CatalogContext = createContext<CatalogSummary>([]);

/** The course list in the page language, sent once by the /learn layout and shared by search, dashboard and lesson outline. */
export function CatalogProvider({ catalog, children }: { catalog: CatalogSummary; children: ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);

export const LAST_LESSON_KEY = 'rm:last';
