// TESTING: What every BookNest page has: the header and the status message.
//
// Page objects expose locators (assertion targets for the tests) and business-level actions.
// They do NOT assert business results: the tests own those checks.
import type { Locator, Page, Response } from '@playwright/test';
import { Header } from './components/Header';

export abstract class BasePage {
	readonly header: Header;
	// <p id="message" role="status">: success and error messages of the page.
	readonly message: Locator;

	constructor(protected readonly page: Page) {
		this.header = new Header(page);
		this.message = page.getByRole('status');
	}

	// Runs a UI action and waits until the API call it triggers has answered. This replaces
	// sleeps: the next step starts as soon as the server has done the work, never earlier.
	protected async waitForApi(method: string, path: string | RegExp, action: () => Promise<void>): Promise<Response> {
		const matchesPath = (url: string) => (typeof path === 'string' ? new URL(url).pathname === path : path.test(url));
		const [response] = await Promise.all([
			this.page.waitForResponse((r) => r.request().method() === method && matchesPath(r.url())),
			action(),
		]);
		return response;
	}
}
