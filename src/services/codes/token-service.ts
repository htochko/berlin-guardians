// src/services/codes/token-service.ts
import type { Auth } from 'firebase/auth';
import { FIREBASE_ENDPOINT, FIREBASE_ENDPOINT_QUERY } from '../firebase';
import type { CodeStatus, CodesRecord } from '../../types/codes';

export interface IssueTicketsInput {
  readonly uid: string;
  readonly gameSlug: string;
  readonly gameName: string;
  readonly quantity: number;
  readonly ttlSeconds?: number;
}

export interface SessionJwtClaims {
  readonly sub: string;
  readonly game: string;
  readonly jti: string;
  readonly iat: number;
  readonly exp: number;
}

export interface CodesStore {
  readonly getUserCodes: (uid: string) => Promise<readonly CodesRecord[]>;
  readonly saveCodes: (records: readonly CodesRecord[]) => Promise<void>;
  readonly markCodeRedeemed: (sessionId: string, redeemDateIso: string) => Promise<void>;
}

interface FirestoreRestValue {
  readonly stringValue?: string;
  readonly booleanValue?: boolean;
  readonly nullValue?: null;
}

interface FirestoreRestDocument {
  readonly fields?: Record<string, FirestoreRestValue>;
}

interface RunQueryResponseItem {
  readonly document?: FirestoreRestDocument;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(base64Url: string): string {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function buildSessionJwt(params: {
  readonly uid: string;
  readonly gameSlug: string;
  readonly sessionId: string;
  readonly issuedAtSec: number;
  readonly expiresAtSec: number;
}): string {
  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = toBase64Url(
    JSON.stringify({
      sub: params.uid,
      game: params.gameSlug,
      jti: params.sessionId,
      iat: params.issuedAtSec,
      exp: params.expiresAtSec,
    }),
  );
  const signature = toBase64Url(`${params.sessionId}.${params.uid}.${params.issuedAtSec}`);
  return `${header}.${payload}.${signature}`;
}

export function parseAndVerifySessionJwt(
  token: string,
  expectedUid?: string,
  nowSec = Math.floor(Date.now() / 1000),
): SessionJwtClaims | null {
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const rawClaims = JSON.parse(fromBase64Url(parts[1])) as Partial<SessionJwtClaims>;
    if (
      typeof rawClaims.sub !== 'string' ||
      typeof rawClaims.game !== 'string' ||
      typeof rawClaims.jti !== 'string' ||
      typeof rawClaims.iat !== 'number' ||
      typeof rawClaims.exp !== 'number'
    ) {
      return null;
    }

    if (rawClaims.exp <= nowSec) {
      return null;
    }

    if (expectedUid && rawClaims.sub !== expectedUid) {
      return null;
    }

    return {
      sub: rawClaims.sub,
      game: rawClaims.game,
      jti: rawClaims.jti,
      iat: rawClaims.iat,
      exp: rawClaims.exp,
    };
  } catch {
    return null;
  }
}

export function issueSessionCodes({
  uid,
  gameSlug,
  gameName,
  quantity,
  ttlSeconds = 60 * 60 * 24 * 7,
}: IssueTicketsInput): CodesRecord[] {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return [];
  }

  const nowMs = Date.now();
  const issuedAtSec = Math.floor(nowMs / 1000);
  const expiresAtSec = issuedAtSec + ttlSeconds;
  const validFrom = new Date(nowMs).toISOString();

  return Array.from({ length: quantity }, (_, idx) => {
    const gameSessionId = `${createSessionId()}_${idx + 1}`;
    const code = buildSessionJwt({
      uid,
      gameSlug,
      sessionId: gameSessionId,
      issuedAtSec,
      expiresAtSec,
    });

    return {
      id: gameSessionId,
      code,
      uid,
      game_slug: gameSlug,
      game_name: gameName,
      game_session_id: gameSessionId,
      valid_from: validFrom,
      redeem_date: null,
      redeemed: false,
      status: 'active',
    };
  });
}

export function createRestCodesStore({
  auth,
  codesCollection = 'codes',
}: {
  readonly auth: Auth;
  readonly codesCollection?: string;
}): CodesStore {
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
    async getUserCodes(uid: string): Promise<readonly CodesRecord[]> {
      const headers = await getAuthHeaders();
      const response = await fetch(FIREBASE_ENDPOINT_QUERY, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: codesCollection }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'uid' },
                op: 'EQUAL',
                value: { stringValue: uid },
              },
            },
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`REST codes runQuery failed (${response.status}): ${errorText}`);
      }

      const rows = (await response.json()) as RunQueryResponseItem[];
      const records: CodesRecord[] = [];

      for (const row of rows) {
        const f = row.document?.fields;
        if (!f) {
          continue;
        }
        const sessionId = f.game_session_id?.stringValue ?? '';
        records.push({
          id: sessionId,
          code: f.code?.stringValue ?? '',
          uid: f.uid?.stringValue ?? uid,
          game_slug: f.game_slug?.stringValue ?? '',
          game_name: f.game_name?.stringValue ?? undefined,
          game_session_id: sessionId,
          valid_from: f.valid_from?.stringValue ?? '',
          redeem_date: f.redeem_date?.stringValue ?? null,
          redeemed: Boolean(f.redeemed?.booleanValue),
          status: (f.status?.stringValue as CodeStatus | undefined) ?? 'active',
        });
      }

      return records;
    },

    async saveCodes(records: readonly CodesRecord[]): Promise<void> {
      const headers = await getAuthHeaders();

      await Promise.all(
        records.map(async (record) => {
          const docPath = `${FIREBASE_ENDPOINT}/${codesCollection}/${record.game_session_id}`;
          const patchUrl =
            `${docPath}?updateMask.fieldPaths=code` +
            `&updateMask.fieldPaths=uid` +
            `&updateMask.fieldPaths=game_slug` +
            `&updateMask.fieldPaths=game_name` +
            `&updateMask.fieldPaths=game_session_id` +
            `&updateMask.fieldPaths=valid_from` +
            `&updateMask.fieldPaths=redeem_date` +
            `&updateMask.fieldPaths=redeemed` +
            `&updateMask.fieldPaths=status`;

          const response = await fetch(patchUrl, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              fields: {
                code: { stringValue: record.code },
                uid: { stringValue: record.uid },
                game_slug: { stringValue: record.game_slug },
                game_name: { stringValue: record.game_name ?? record.game_slug },
                game_session_id: { stringValue: record.game_session_id },
                valid_from: { stringValue: record.valid_from },
                redeem_date:
                  record.redeem_date === null
                    ? { nullValue: null }
                    : { stringValue: record.redeem_date },
                redeemed: { booleanValue: record.redeemed },
                status: { stringValue: record.status ?? 'active' },
              },
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`REST saveCode failed (${response.status}): ${errorText}`);
          }
        }),
      );
    },

    async markCodeRedeemed(sessionId: string, redeemDateIso: string): Promise<void> {
      const headers = await getAuthHeaders();
      const docPath = `${FIREBASE_ENDPOINT}/${codesCollection}/${sessionId}`;
      const patchUrl =
        `${docPath}?updateMask.fieldPaths=redeemed` +
        `&updateMask.fieldPaths=redeem_date` +
        `&updateMask.fieldPaths=status`;

      const response = await fetch(patchUrl, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          fields: {
            redeemed: { booleanValue: true },
            redeem_date: { stringValue: redeemDateIso },
            status: { stringValue: 'archived' },
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`REST redeemCode failed (${response.status}): ${errorText}`);
      }
    },
  };
}

export function createCodesService(store: CodesStore) {
  return {
    async issueAndPersistTickets(input: IssueTicketsInput): Promise<CodesRecord[]> {
      const issued = issueSessionCodes(input);
      if (issued.length === 0) {
        return [];
      }
      await store.saveCodes(issued);
      return issued;
    },

    async loadActiveUserCodes(uid: string): Promise<CodesRecord[]> {
      const all = await store.getUserCodes(uid);
      return all.filter(
        (record) => !record.redeemed && parseAndVerifySessionJwt(record.code, uid) !== null,
      );
    },

    async redeemCode(record: CodesRecord, uid: string): Promise<CodesRecord> {
      if (record.redeemed) {
        throw new Error('Session code has already been redeemed');
      }

      const claims = parseAndVerifySessionJwt(record.code, uid);
      if (!claims || claims.jti !== record.game_session_id) {
        throw new Error('Session token is invalid or expired');
      }

      const redeemDate = new Date().toISOString();
      await store.markCodeRedeemed(record.game_session_id, redeemDate);

      return {
        ...record,
        redeemed: true,
        redeem_date: redeemDate,
        status: 'archived',
      };
    },
  };
}
