// src/api/contributors-api.ts
import type { UsersRecord } from '../types/users';
import { restRunCollectionQuery, type RunQueryDocument } from './firestore-rest';
import { toContributor, type ContributorEntry } from './contributors-mapper';

const CONTRIBUTORS_COLLECTION = 'contributors';
const MAX_CONTRIBUTORS = 20;

export async function fetchContributors(): Promise<Partial<UsersRecord>[]> {
  const documents: RunQueryDocument[] = await restRunCollectionQuery(
    CONTRIBUTORS_COLLECTION,
    MAX_CONTRIBUTORS,
  );

  return documents
    .map(toContributor)
    .sort((a: ContributorEntry, b: ContributorEntry) => a.order - b.order)
    .map((entry: ContributorEntry) => entry.user);
}
