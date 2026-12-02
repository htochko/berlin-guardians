// src/services/codes/purchase-tickets.ts
import type { CodesRecord, SessionToken } from '../../types/codes';
import type { productsRecord } from '../../types/products';
import type { UsersRecord } from '../../types/users';

export interface TicketStore {
  getUser: (uid: string) => Promise<UsersRecord | null>;
  updateUserBalance: (uid: string, nextBalanceCents: number) => Promise<void>;
  saveIssuedCodes: (records: readonly CodesRecord[]) => Promise<readonly CodesRecord[]>;
}

export interface TokenSigner {
  issueToken: (payload: {
    readonly uid: string;
    readonly gameSlug: string;
    readonly sessionId: string;
  }) => Promise<string> | string;
}

export interface PurchaseTicketsInput {
  readonly uid: string;
  readonly product: productsRecord;
  readonly quantity: number;
  readonly nowIso?: string;
}

export type PurchaseTicketsResult =
  | {
      readonly ok: true;
      readonly chargedCents: number;
      readonly remainingBalanceCents: number;
      readonly tokens: readonly SessionToken[];
    }
  | {
      readonly ok: false;
      readonly reason: 'invalid_quantity' | 'user_not_found' | 'insufficient_balance';
      readonly currentBalanceCents?: number;
      readonly requiredCents?: number;
    };

export function createTicketPurchaser(store: TicketStore, signer: TokenSigner) {
  return async function purchaseTickets(
    input: PurchaseTicketsInput,
  ): Promise<PurchaseTicketsResult> {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return { ok: false, reason: 'invalid_quantity' };
    }

    const user = await store.getUser(input.uid);
    if (!user) {
      return { ok: false, reason: 'user_not_found' };
    }

    const requiredCents = input.product.priceCents * input.quantity;
    if (user.balance_cents < requiredCents) {
      return {
        ok: false,
        reason: 'insufficient_balance',
        currentBalanceCents: user.balance_cents,
        requiredCents,
      };
    }

    const nextBalanceCents = user.balance_cents - requiredCents;
    const validFrom = input.nowIso ?? new Date().toISOString();

    const draftCodes: CodesRecord[] = [];
    for (let i = 0; i < input.quantity; i += 1) {
      const sessionId = `${input.product.slug}-${Date.now()}-${i + 1}`;
      const jwt = await signer.issueToken({
        uid: input.uid,
        gameSlug: input.product.slug,
        sessionId,
      });

      draftCodes.push({
        code: jwt,
        uid: input.uid,
        game_slug: input.product.slug,
        game_name: input.product.name,
        game_session_id: sessionId,
        valid_from: validFrom,
        redeem_date: null,
        redeemed: false,
        status: 'active',
      });
    }

    await store.updateUserBalance(input.uid, nextBalanceCents);
    const saved = await store.saveIssuedCodes(draftCodes);

    const tokens: SessionToken[] = saved.map((item, idx) => ({
      id: item.id ?? `${input.product.slug}-token-${idx + 1}`,
      gameSlug: item.game_slug,
      gameName: item.game_name ?? input.product.name,
      jwt: item.code,
      redeemed: item.redeemed,
    }));

    return {
      ok: true,
      chargedCents: requiredCents,
      remainingBalanceCents: nextBalanceCents,
      tokens,
    };
  };
}
