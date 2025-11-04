'use client';

import { type PropsWithChildren } from 'react';

/**
 * Placeholder until TanStack Query is wired.
 * Keeps component tree stable for downstream workers.
 */
export function QueryProvider({ children }: PropsWithChildren) {
  return <>{children}</>;
}
