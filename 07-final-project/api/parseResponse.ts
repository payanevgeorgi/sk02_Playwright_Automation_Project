// TESTING: Reads a typed body from a response that is part of test SETUP, not of the check.
//
// Tests that verify the API assert the status code themselves with `expect`. Fixtures and
// seeding helpers only need the data, but a failed seed must stop the test with a clear reason
// ("seed: add book 12 to the cart: expected 201, got 409 ...") instead of a confusing failure later.
import type { APIResponse } from '@playwright/test';

export async function parseResponse<T>(response: APIResponse, expectedStatus: number, action: string): Promise<T> {
	if (response.status() !== expectedStatus) {
		throw new Error(`${action}: expected HTTP ${expectedStatus}, got ${response.status()} ${await response.text()}`);
	}
	return (await response.json()) as T;
}
