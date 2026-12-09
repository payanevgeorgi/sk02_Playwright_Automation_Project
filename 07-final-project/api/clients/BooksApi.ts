// TESTING: Wraps the catalog endpoints: genres, books and promo codes.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { BookQuery, CreateBookInput, UpdateBookInput } from '../types';

export class BooksApi {
	constructor(private readonly request: APIRequestContext) {}

	genres(): Promise<APIResponse> {
		return this.request.get('/api/genres');
	}

	// Playwright adds the query object to the URL: /api/books?search=...&genre=...&sort=...
	list(query: BookQuery = {}): Promise<APIResponse> {
		return this.request.get('/api/books', { params: { ...query } });
	}

	get(id: number): Promise<APIResponse> {
		return this.request.get(`/api/books/${id}`);
	}

	create(input: CreateBookInput): Promise<APIResponse> {
		return this.request.post('/api/books', { data: input });
	}

	update(id: number, changes: UpdateBookInput): Promise<APIResponse> {
		return this.request.patch(`/api/books/${id}`, { data: changes });
	}

	delete(id: number): Promise<APIResponse> {
		return this.request.delete(`/api/books/${id}`);
	}

	promo(code: string): Promise<APIResponse> {
		return this.request.get(`/api/promo/${encodeURIComponent(code)}`);
	}
}
