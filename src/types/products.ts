// src/types/products
export interface productsRecord {
  readonly slug: string;
  readonly name: string;
  readonly priceCents: number;
  readonly heroImageSrc: string;
  readonly cardImageSrc?: string;
  readonly featured?: boolean;
  readonly fullDescription?: string;
  readonly heroImageSrcset?: string;
  readonly heroImageAlt?: string;
  readonly cardImageAlt?: string;
  readonly shortDescription?: string;
  readonly specsDurationFrom?: number;
  readonly specsDurationTo?: number;
  readonly specsPlayer?: string;
  readonly status?: string;
  readonly url?: string;
}

export const PRODUCT_DB_NAME = 'product';
