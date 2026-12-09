// TESTING: Wraps the /api/auth endpoints.
//
// Like a page object, but for the backend: a test calls `auth.login(...)` and never knows the
// URL, the method or the body shape. Methods return the raw APIResponse, so negative tests can
// still check the status code and the error body.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Credentials, RegisterInput } from '../types';

export class AuthApi {
	// The context decides WHO is calling (anonymous or with a Bearer token), not the client.
	constructor(private readonly request: APIRequestContext) {}

	register(input: RegisterInput): Promise<APIResponse> {
		return this.request.post('/api/auth/register', { data: input });
	}

	login(credentials: Credentials): Promise<APIResponse> {
		return this.request.post('/api/auth/login', { data: credentials });
	}

	logout(): Promise<APIResponse> {
		return this.request.post('/api/auth/logout');
	}

	me(): Promise<APIResponse> {
		return this.request.get('/api/auth/me');
	}
}
