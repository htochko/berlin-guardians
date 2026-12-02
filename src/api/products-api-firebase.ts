import type { Product, ProductDetails } from '../types/product';
import { ProductNotFoundError } from './errors';
import {
  extractSlugFromName,
  restRunCollectionQuery,
  type RunQueryDocument,
} from './firestore-rest';
import { toProduct, toProductDetails } from './products-mapper';

const PRODUCTS_COLLECTION = 'product'; // not "products": that one is unused
const MAX_PRODUCTS = 100;

let documentsPromise: Promise<readonly RunQueryDocument[]> | undefined;

function fetchDocuments(): Promise<readonly RunQueryDocument[]> {
  documentsPromise ??= restRunCollectionQuery(PRODUCTS_COLLECTION, MAX_PRODUCTS).catch(
    (error: unknown): never => {
      documentsPromise = undefined;
      throw error;
    },
  );

  return documentsPromise;
}

export async function fetchAllProducts(): Promise<readonly Product[]> {
  const documents: readonly RunQueryDocument[] = await fetchDocuments();

  return documents
    .map((document: RunQueryDocument): Product => toProduct(document))
    .sort((a: Product, b: Product) => a.name.localeCompare(b.name));
}

export async function fetchProductDetails(
  slug: string,
  signal?: AbortSignal,
): Promise<ProductDetails> {
  const documents: readonly RunQueryDocument[] = await fetchDocuments();
  signal?.throwIfAborted();

  const document: RunQueryDocument | undefined = documents.find(
    (item: RunQueryDocument): boolean => extractSlugFromName(item.name) === slug,
  );
  if (document === undefined) {
    throw new ProductNotFoundError(slug);
  }

  return toProductDetails(document);
}

export function fetchRawProducts(): Promise<readonly RunQueryDocument[]> {
  return fetchDocuments();
}
