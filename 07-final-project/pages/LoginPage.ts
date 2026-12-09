// TESTING: Login ("/login"). Supports ?returnTo=/some/page to go back after the login.
import type { Locator, Page } from '@playwright/test';
import type { Credentials } from '../api/types';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
	readonly emailInput: Locator;
	readonly passwordInput: Locator;
	readonly submitButton: Locator;

	constructor(page: Page) {
		super(page);
		this.emailInput = page.getByLabel('Email');
		this.passwordInput = page.getByLabel('Password');
		this.submitButton = page.getByRole('button', { name: 'Log in' });
	}

	async open(): Promise<void> {
		await this.page.goto('/login');
	}

	async login(credentials: Credentials): Promise<void> {
		await this.emailInput.fill(credentials.email);
		await this.passwordInput.fill(credentials.password);
		await this.submitButton.click();
	}
}
