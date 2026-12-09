// TESTING: The header that app.js renders on EVERY page: links, cart badge, user name, Log out.
//
// A component object, not a page: every page object owns one (BasePage.header), so a change in
// the header is fixed here once, for all pages.
import type { Locator, Page } from '@playwright/test';

export class Header {
	readonly root: Locator;
	readonly cartCount: Locator;
	readonly currentUser: Locator;
	readonly logoutButton: Locator;
	readonly loginLink: Locator;
	readonly myOrdersLink: Locator;
	readonly adminLink: Locator;

	constructor(page: Page) {
		// <header> at the top of <body> has the ARIA role "banner".
		this.root = page.getByRole('banner');
		this.cartCount = this.root.getByTestId('cart-count');
		this.currentUser = this.root.getByTestId('current-user');
		this.logoutButton = this.root.getByRole('button', { name: 'Log out' });
		this.loginLink = this.root.getByRole('link', { name: 'Log in', exact: true });
		this.myOrdersLink = this.root.getByRole('link', { name: 'My orders' });
		this.adminLink = this.root.getByRole('link', { name: 'Admin' });
	}

	async logout(): Promise<void> {
		await this.logoutButton.click();
	}
}
