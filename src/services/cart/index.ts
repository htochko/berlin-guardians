// src/services/cart/index.ts
import type { productsRecord } from '../../types/products';
import { fetchRawProducts } from '../../api/products-api';
import { toProductsRecord } from '../../api/products-adapter';
import { createRestCartStore } from './firestore-cart-store';
import { createCartService } from './cart-service';
import { getFirebaseAuth } from '../firebase';

let cachedProducts: readonly productsRecord[] = [];
let pendingProductsPromise: Promise<readonly productsRecord[]> | null = null;

export async function refreshMappedProductsCache(): Promise<readonly productsRecord[]> {
  // Deduplicate concurrent fetches while populating the mapped product cache
  if (pendingProductsPromise) {
    return pendingProductsPromise;
  }

  pendingProductsPromise = (async () => {
    const raw = await fetchRawProducts();
    cachedProducts = raw.map(toProductsRecord);
    return cachedProducts;
  })().finally(() => {
    pendingProductsPromise = null;
  });

  return pendingProductsPromise;
}

function getMappedProducts(): readonly productsRecord[] | Promise<readonly productsRecord[]> {
  if (cachedProducts.length > 0) {
    return cachedProducts;
  }
  return refreshMappedProductsCache();
}

const firestoreCartStore = createRestCartStore({ auth: getFirebaseAuth() });

export const cartService = createCartService(firestoreCartStore, getMappedProducts);
