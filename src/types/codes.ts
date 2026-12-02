// src/types/codes.ts
// redeem codes for user
export type CodesRecord = {
  readonly id?: string;
  readonly code: string; // JWT или код сессии
  readonly uid: string;
  readonly game_slug: string;
  readonly game_name?: string;
  readonly game_session_id: string;
  readonly valid_from: string; // ISO date string
  readonly redeem_date: string | null;
  readonly redeemed: boolean;
  readonly status?: CodeStatus;
};

export type CodeStatus = 'pending' | 'active' | 'paused' | 'archived';

export interface SessionToken {
  readonly id: string;
  readonly gameSlug: string;
  readonly gameName: string;
  readonly jwt: string;
  readonly redeemed: boolean;
}
