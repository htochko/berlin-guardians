// src/api/products-adapter.ts
import { toNumber, type RunQueryDocument } from './firestore-rest';
import type { productsRecord } from '../types/products';
import { createImage } from './products-mapper';
import { withBase } from '../utils/url';

function toSlug(value: string): string {
  // Normalize product titles or mixed-case slugs into kebab-case matching game_slug
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function toProductsRecord(doc: RunQueryDocument): productsRecord {
  // Extract core cart fields from Firestore REST document fields
  const fields = doc.fields ?? {};
  const rawSlug = fields.slug?.stringValue ?? doc.name?.split('/').pop() ?? '';
  const name = fields.name?.stringValue ?? '';
  const slug = toSlug(rawSlug || name);
  const heroImageSrc =
    fields.heroImageSrc?.stringValue ??
    withBase(createImage(slug, 'hero', (doc.fields?.heroImageAlt as string) ?? name).fallback);

  return {
    slug,
    name,
    priceCents: toNumber(fields.priceCents),
    heroImageSrc,
    url: fields.url?.stringValue,
  };
}
