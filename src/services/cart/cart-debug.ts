// src/services/cart/cart-debug.ts
import { fetchAllProducts } from '../../api/products-api';
import type { RunQueryDocument } from '../../api/firestore-rest';
import { toProductsRecord } from '../../api/products-adapter';
import type { productsRecord } from '../../types/products';
import type { HydratedCartItem } from './cart-service';
import { getFirebaseAuth } from '../firebase';
import { cartService } from './index';
import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseDb } from '../firebase';

export async function debugCartPipeline(): Promise<void> {
  // Inspect hydrated cart items and verify every item's product slug exists in catalog
  const user = getFirebaseAuth().currentUser;
  console.log('[cart-debug] auth user:', user ? { uid: user.uid, email: user.email } : null);

  if (!user) {
    console.warn('[cart-debug] No signed-in user; skipping Firestore cart query');
    return;
  }

  try {
    const [items, rawProducts] = await Promise.all([
      cartService.loadUserCart(user.uid),
      fetchAllProducts(),
    ]);

    const cartItems: readonly HydratedCartItem[] = items;
    const productDocs = (
      Array.isArray(rawProducts) ? rawProducts : []
    ) as readonly RunQueryDocument[];
    const mappedProducts: readonly productsRecord[] = productDocs.map(toProductsRecord);
    const slugs = new Set(mappedProducts.map((item) => item.slug));
    const unmatched = cartItems.filter((entry) => !slugs.has(entry.product.slug));

    console.log('[cart-debug] hydrated cart items:', cartItems);
    console.log('[cart-debug] mapped product slugs:', [...slugs]);
    console.log('[cart-debug] unmatched cart items:', unmatched);
  } catch (error: unknown) {
    console.error('[cart-debug] Failed loading cart or products:', error);
  }

  const ref = doc(getFirebaseDb(), 'carts', `${user.uid}_virtual-music-kit`);
  const snap = await getDoc(ref);
  console.log('[cart-debug] direct doc exists:', snap.exists(), snap.data());
}
