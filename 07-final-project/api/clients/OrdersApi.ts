// TESTING: Wraps the /api/orders endpoints. Every call acts as the context's user.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { PlaceOrderInput } from '../types';

export class OrdersApi {
	constructor(private readonly request: APIRequestContext) {}

	place(input: PlaceOrderInput): Promise<APIResponse> {
		return this.request.post('/api/orders', { data: input });
	}

	list(): Promise<APIResponse> {
		return this.request.get('/api/orders');
	}

	get(id: number): Promise<APIResponse> {
		return this.request.get(`/api/orders/${id}`);
	}

	cancel(id: number): Promise<APIResponse> {
		return this.request.post(`/api/orders/${id}/cancel`);
	}
}
