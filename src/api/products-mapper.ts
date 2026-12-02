import type {
  Product,
  ProductDetails,
  ProductExtra,
  ProductImage,
  ProductStatus,
} from '../types/product';
import {
  extractSlugFromName,
  extractSlugFromRef,
  toBoolean,
  toNumber,
  type RunQueryDocument,
} from './firestore-rest';

type ImageKind = 'hero' | 'card';

const IMAGE_SIZE: Readonly<Record<ImageKind, { readonly width: number; readonly height: number }>> =
  {
    hero: { width: 460, height: 215 }, // cover of the catalog card
    card: { width: 1920, height: 1080 }, // picture in the product dialog
  };

export function createImage(slug: string, kind: ImageKind, alt: string): ProductImage {
  const path = `/assets/images/games/${slug}-${kind}`;

  return {
    alt,
    ...IMAGE_SIZE[kind],
    sources: [{ type: 'image/webp', srcset: `${path}.webp 1x, ${path}@2x.webp 2x` }],
    fallback: `${path}.jpg`,
  };
}

function getSlug(document: RunQueryDocument): string {
  return document.fields?.slug?.stringValue ?? extractSlugFromName(document.name);
}

function toStatus(value: string | undefined): ProductStatus {
  if (value === 'available' || value === 'coming-soon') {
    return value;
  }
  console.warn(`Unknown product status: ${String(value)}`);
  return 'coming-soon';
}

export function toProduct(document: RunQueryDocument): Product {
  const fields = document.fields ?? {};
  const slug: string = getSlug(document);

  return {
    slug,
    name: fields.name?.stringValue ?? '',
    category: extractSlugFromRef(fields.genre),
    priceCents: toNumber(fields.priceCents, 0),
    status: toStatus(fields.status?.stringValue),
    isFeatured: toBoolean(fields.featured, false),
    shortDescription: fields.shortDescription?.stringValue ?? '',
    heroImage: createImage(slug, 'hero', fields.heroImageAlt?.stringValue ?? ''),
  };
}

export function toProductExtra(document: RunQueryDocument): ProductExtra {
  const fields = document.fields ?? {};

  return {
    fullDescription: fields.fullDescription?.stringValue ?? '',
    cardImage: createImage(getSlug(document), 'card', fields.cardImageAlt?.stringValue ?? ''),
    specs: {
      players: fields.specsPlayers?.stringValue ?? '',
      durationFrom: toNumber(fields.specsDurationFrom, 0),
      durationTo: toNumber(fields.specsDurationTo, 0),
    },
  };
}

export function toProductDetails(document: RunQueryDocument): ProductDetails {
  return { ...toProduct(document), ...toProductExtra(document) };
}
