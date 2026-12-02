// src/services/cart/firestore-cart-store.ts
import type { Auth } from 'firebase/auth';
import { FIREBASE_ENDPOINT, FIREBASE_ENDPOINT_QUERY } from '../firebase';
import type { CartsRecord } from '../../types/carts';
import type { CartStore } from './cart-service';

export interface RestCartStoreOptions {
  readonly auth: Auth;
  readonly cartsCollection?: string;
}

interface FirestoreRestValue {
  readonly stringValue?: string;
  readonly integerValue?: string | number;
}

interface FirestoreRestDocument {
  readonly name?: string;
  readonly fields?: Record<string, FirestoreRestValue>;
}

interface RunQueryResponseItem {
  readonly document?: FirestoreRestDocument;
}

function buildCartDocId(uid: string, gameSlug: string): string {
  return `${uid}_${gameSlug}`;
}

function parseIntValue(val: FirestoreRestValue | undefined): number {
  if (!val || val.integerValue === undefined) {
    return 0;
  }
  const num = typeof val.integerValue === 'number' ? val.integerValue : Number(val.integerValue);
  return Number.isFinite(num) ? num : 0;
}

export function createRestCartStore({
  auth,
  cartsCollection = 'carts',
}: RestCartStoreOptions): CartStore {
  async function getAuthHeaders(): Promise<Record<string, string>> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User is not authenticated');
    }
    const token = await user.getIdToken();
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }

  return {
    async getUserCart(uid: string): Promise<readonly CartsRecord[]> {
      // Query user cart items via Firestore REST :runQuery with Bearer token
      const headers = await getAuthHeaders();
      const body = {
        structuredQuery: {
          from: [{ collectionId: cartsCollection }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'uid' },
              op: 'EQUAL',
              value: { stringValue: uid },
            },
          },
        },
      };

      const response = await fetch(FIREBASE_ENDPOINT_QUERY, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`REST runQuery failed (${response.status}): ${errorText}`);
      }

      const rows = (await response.json()) as RunQueryResponseItem[];
      const records: CartsRecord[] = [];

      for (const row of rows) {
        if (!row.document?.fields) {
          continue;
        }
        const f = row.document.fields;
        records.push({
          uid: f.uid?.stringValue ?? uid,
          game_slug: f.game_slug?.stringValue ?? '',
          quantity: parseIntValue(f.quantity),
        });
      }

      return records;
    },

    async setItemQuantity(uid: string, gameSlug: string, quantity: number): Promise<void> {
      const headers = await getAuthHeaders();
      const docId = buildCartDocId(uid, gameSlug);
      const docPath = `${FIREBASE_ENDPOINT}/${cartsCollection}/${docId}`;
      const safeQty = Math.max(0, Math.trunc(quantity));

      // PATCH with updateMask persists zero quantity so the item stays visible until removed
      const patchUrl =
        `${docPath}?updateMask.fieldPaths=uid` +
        `&updateMask.fieldPaths=game_slug` +
        `&updateMask.fieldPaths=quantity`;

      const patchResponse = await fetch(patchUrl, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          fields: {
            uid: { stringValue: uid },
            game_slug: { stringValue: gameSlug },
            quantity: { integerValue: String(safeQty) },
          },
        }),
      });

      if (!patchResponse.ok) {
        const errorText = await patchResponse.text();
        throw new Error(`REST upsert failed (${patchResponse.status}): ${errorText}`);
      }
    },

    async removeItem(uid: string, gameSlug: string): Promise<void> {
      await this.setItemQuantity(uid, gameSlug, 0);
    },
  };
}
