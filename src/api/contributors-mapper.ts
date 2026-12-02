// src/api/contributors-mapper.ts
import type { UsersRecord } from '../types/users';
import {
  extractSlugFromName,
  toNullableString,
  toNumber,
  type RunQueryDocument,
} from './firestore-rest';

export interface ContributorEntry {
  readonly order: number;
  readonly user: Partial<UsersRecord>;
}

function pick(value: string | null): string | undefined {
  return value === null || value.trim() === '' ? undefined : value.trim();
}

export function toContributor(document: RunQueryDocument): ContributorEntry {
  const fields = document.fields ?? {};

  return {
    order: toNumber(fields.order, Number.MAX_SAFE_INTEGER),
    user: {
      username: extractSlugFromName(document.name),
      full_name: pick(toNullableString(fields.full_name)),
      bio: pick(toNullableString(fields.bio)),
      logo_img: pick(toNullableString(fields.logo_img)),
      contributions: pick(toNullableString(fields.contributions)),
      linkedin_link: pick(toNullableString(fields.linkedin_link)),
      github_link: pick(toNullableString(fields.github_link)),
      discord_link: pick(toNullableString(fields.discord_link)),
    },
  };
}
