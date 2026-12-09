// TESTING: Wraps the /api/cart endpoints. Every call acts on the cart of the context's user.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { CartItemInput } from '../types';

export class CartApi {
	constructor(private readonly request: APIRequestContext) {}

	// `promo` is optional: GET /api/cart?promo=WELCOME10 returns the cart with the discount applied.
	get(promo?: string): Promise<APIResponse> {
		return this.request.get('/api/cart', { params: promo === undefined ? {} : { promo } });
	}

	addItem(item: CartItemInput): Promise<APIResponse> {
		return this.request.post('/api/cart/items', { data: item });
	}

	updateItem(bookId: number, quantity: number): Promise<APIResponse> {
		return this.request.patch(`/api/cart/items/${bookId}`, { data: { quantity } });
	}

	removeItem(bookId: number): Promise<APIResponse> {
		return this.request.delete(`/api/cart/items/${bookId}`);
	}
}
