// TESTING: Registration ("/register"). Validation messages come from the API.
import type { Locator, Page } from '@playwright/test';
import type { RegisterInput } from '../api/types';
import { BasePage } from './BasePage';

export class RegisterPage extends BasePage {
	readonly nameInput: Locator;
	readonly emailInput: Locator;
	readonly passwordInput: Locator;
	readonly submitButton: Locator;

	constructor(page: Page) {
		super(page);
		this.nameInput = page.getByLabel('Full name');
		this.emailInput = page.getByLabel('Email');
		this.passwordInput = page.getByLabel('Password');
		this.submitButton = page.getByRole('button', { name: 'Register' });
	}

	async open(): Promise<void> {
		await this.page.goto('/register');
	}

	async register(input: RegisterInput): Promise<void> {
		await this.nameInput.fill(input.name);
		await this.emailInput.fill(input.email);
		await this.passwordInput.fill(input.password);
		await this.submitButton.click();
	}
}
