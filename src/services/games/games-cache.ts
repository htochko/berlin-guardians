// src/services/games/games-cache.ts
import { type productsRecord, PRODUCT_DB_NAME } from '../../types/products';
import type { RunQueryDocument } from '../../api/firestore-rest';
import { toProductsRecord } from '../../api/products-adapter';
import { FIREBASE_ENDPOINT_QUERY } from '../firebase';

const gamesByKey = new Map<string, productsRecord>();
const inflightByKey = new Map<string, Promise<productsRecord | null>>();

export function hasGame(slugOrId: string): boolean {
  return gamesByKey.has(slugOrId.trim());
}

export function getCachedGame(slugOrId: string): productsRecord | undefined {
  return gamesByKey.get(slugOrId.trim());
}

export function primeGames(records: readonly productsRecord[]): void {
  for (const record of records) {
    if (record.slug) {
      gamesByKey.set(record.slug, record);
    }
  }
}

async function fetchGameDocumentById(docId: string): Promise<RunQueryDocument | null> {
  const withoutQuery = FIREBASE_ENDPOINT_QUERY.split('?')[0].replace(/:runQuery$/, '');
  const url = `${withoutQuery.replace(/\/+$/, '')}/${PRODUCT_DB_NAME}/${encodeURIComponent(docId)}`;
  const res = await fetch(url);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch game doc "${docId}": HTTP ${res.status}`);
  }
  return (await res.json()) as RunQueryDocument;
}

export async function ensureGame(slugOrId: string): Promise<productsRecord | null> {
  const normalizedKey = slugOrId.trim();
  if (!normalizedKey) {
    return null;
  }

  const cached = gamesByKey.get(normalizedKey);
  if (cached) {
    return cached;
  }

  const pending = inflightByKey.get(normalizedKey);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<productsRecord | null> => {
    try {
      const doc = await fetchGameDocumentById(normalizedKey);
      if (!doc) {
        return null;
      }

      const record = toProductsRecord(doc);
      if (record.slug) {
        gamesByKey.set(record.slug, record);
      }
      gamesByKey.set(normalizedKey, record);
      return record;
    } finally {
      inflightByKey.delete(normalizedKey);
    }
  })();

  inflightByKey.set(normalizedKey, promise);
  return promise;
}
