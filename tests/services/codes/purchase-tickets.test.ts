// src/services/codes/purchase-tickets.test.ts
import { describe, expect, it, vi } from 'vitest';
import type { CodesRecord } from '../../../src/types/codes';
import type { productsRecord } from '../../../src/types/products';
import type { UsersRecord } from '../../../src/types/users';
import {
  createTicketPurchaser,
  type TicketStore,
  type TokenSigner,
} from '../../../src/services/codes/purchase-ticket';

const sampleProduct: productsRecord = {
  slug: 'memory-game',
  name: 'Memory Game',
  priceCents: 399,
  heroImageSrc: '/assets/memory.jpg',
};

const sampleUser: UsersRecord = {
  uid: 'user-1',
  username: 'player_one',
  balance_cents: 5000,
  currency: 'EUR',
  is_admin: false,
  is_contributor: false,
  registered_from: 'web',
};

function createMockStore(initialUser: UsersRecord | null = sampleUser) {
  let currentUser = initialUser ? { ...initialUser } : null;
  const savedBatches: CodesRecord[][] = [];

  const store: TicketStore = {
    getUser: vi.fn(async (uid: string) =>
      currentUser && currentUser.uid === uid ? { ...currentUser } : null,
    ),
    updateUserBalance: vi.fn(async (uid: string, nextBalanceCents: number) => {
      if (currentUser && currentUser.uid === uid) {
        currentUser = { ...currentUser, balance_cents: nextBalanceCents };
      }
    }),
    saveIssuedCodes: vi.fn(async (records: readonly CodesRecord[]) => {
      const withIds = records.map((rec, index) => ({
        ...rec,
        id: `code-doc-${index + 1}`,
      }));
      savedBatches.push(withIds);
      return withIds;
    }),
  };

  return { store, savedBatches, getUserState: () => currentUser };
}

describe('createTicketPurchaser', () => {
  it('charges balance immediately and creates unredeemed code records per ticket', async () => {
    const { store, savedBatches, getUserState } = createMockStore();
    const signer: TokenSigner = {
      issueToken: vi.fn(({ gameSlug, sessionId }) => `jwt.${gameSlug}.${sessionId}`),
    };

    const purchase = createTicketPurchaser(store, signer);
    const result = await purchase({
      uid: 'user-1',
      product: sampleProduct,
      quantity: 2,
      nowIso: '2026-11-30T07:00:00.000Z',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.chargedCents).toBe(798);
    expect(result.remainingBalanceCents).toBe(4202);
    expect(result.tokens).toHaveLength(2);
    expect(result.tokens[0]?.redeemed).toBe(false);
    expect(getUserState()?.balance_cents).toBe(4202);

    expect(savedBatches).toHaveLength(1);
    expect(savedBatches[0]).toHaveLength(2);
    expect(savedBatches[0]?.[0]).toMatchObject({
      uid: 'user-1',
      game_slug: 'memory-game',
      game_name: 'Memory Game',
      redeemed: false,
      redeem_date: null,
      valid_from: '2026-11-30T07:00:00.000Z',
      status: 'active',
    });
  });

  it('rejects purchase without mutating balance or saving codes when balance is insufficient', async () => {
    const poorUser: UsersRecord = { ...sampleUser, balance_cents: 300 };
    const { store, getUserState } = createMockStore(poorUser);
    const signer: TokenSigner = {
      issueToken: vi.fn(() => 'jwt.unused'),
    };

    const purchase = createTicketPurchaser(store, signer);
    const result = await purchase({
      uid: 'user-1',
      product: sampleProduct,
      quantity: 1,
    });

    expect(result).toEqual({
      ok: false,
      reason: 'insufficient_balance',
      currentBalanceCents: 300,
      requiredCents: 399,
    });
    expect(store.updateUserBalance).not.toHaveBeenCalled();
    expect(store.saveIssuedCodes).not.toHaveBeenCalled();
    expect(getUserState()?.balance_cents).toBe(300);
  });

  it('rejects non-positive or non-integer quantities', async () => {
    const { store } = createMockStore();
    const signer: TokenSigner = { issueToken: vi.fn(() => 'jwt.unused') };
    const purchase = createTicketPurchaser(store, signer);

    const resZero = await purchase({
      uid: 'user-1',
      product: sampleProduct,
      quantity: 0,
    });
    const resFloat = await purchase({
      uid: 'user-1',
      product: sampleProduct,
      quantity: 1.5,
    });

    expect(resZero).toEqual({ ok: false, reason: 'invalid_quantity' });
    expect(resFloat).toEqual({ ok: false, reason: 'invalid_quantity' });
    expect(store.getUser).not.toHaveBeenCalled();
  });

  it('returns user_not_found when user does not exist', async () => {
    const { store } = createMockStore(null);
    const signer: TokenSigner = { issueToken: vi.fn(() => 'jwt.unused') };
    const purchase = createTicketPurchaser(store, signer);

    const result = await purchase({
      uid: 'missing-user',
      product: sampleProduct,
      quantity: 1,
    });

    expect(result).toEqual({ ok: false, reason: 'user_not_found' });
  });
});
