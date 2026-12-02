// tests/components/product-details.test.ts
import { describe, expect, it, vi } from 'vitest';
import { createProductDetails } from '../../src/components/product-details/product-details';
import type { ProductDetails } from '../../src/types/product';
import { createImage } from '../../src/api/products-mapper';

const sampleDetails: ProductDetails = {
  slug: 'memory-game',
  name: 'Memory Game',
  priceCents: 399,
  category: 'arcade',
  isFeatured: true,
  specs: {
    players: '1-2',
    durationFrom: 5,
    durationTo: 15,
  },
  shortDescription: 'Test description',
  heroImage: createImage('memory-game', 'card', 'description'),
  fullDescription: 'Test description',
  cardImage: createImage('memory-game', 'card', 'description'),
  status: 'available',
};

describe('createProductDetails action', () => {
  it('calls onAddToCart when clicking Add session to cart in default state', () => {
    const onAddToCart = vi.fn();
    const element = createProductDetails(sampleDetails, 'default', { onAddToCart });

    const button = element.querySelector('button');
    expect(button?.textContent).toContain('Add session to cart');

    button?.click();
    expect(onAddToCart).toHaveBeenCalledTimes(1);
    expect(onAddToCart).toHaveBeenCalledWith(sampleDetails);
  });
});
