// TESTING: Admin ("/admin"): add books, change stock, delete books. Customers see "Access denied".
import type { Locator, Page } from '@playwright/test';
import type { BookForm } from '../test-data/cases/admin.cases';
import { BasePage } from './BasePage';

export class AdminPage extends BasePage {
	readonly titleInput: Locator;
	readonly authorInput: Locator;
	readonly genreSelect: Locator;
	readonly priceInput: Locator;
	readonly stockInput: Locator;
	readonly descriptionInput: Locator;
	readonly addBookButton: Locator;
	readonly bookRows: Locator;
	readonly accessDenied: Locator;

	constructor(page: Page) {
		super(page);
		// exact: true, because the stock inputs in the table are labelled "Stock for <title>".
		this.titleInput = page.getByLabel('Title', { exact: true });
		this.authorInput = page.getByLabel('Author', { exact: true });
		this.genreSelect = page.getByLabel('Genre');
		this.priceInput = page.getByLabel('Price (€)', { exact: true });
		this.stockInput = page.getByLabel('Stock', { exact: true });
		this.descriptionInput = page.getByLabel('Description', { exact: true });
		this.addBookButton = page.getByRole('button', { name: 'Add book' });
		this.bookRows = page.getByTestId('admin-book-row');
		this.accessDenied = page.getByTestId('access-denied');
	}

	async open(): Promise<void> {
		await this.page.goto('/admin');
	}

	bookRow(title: string): Locator {
		return this.bookRows.filter({ has: this.page.getByRole('cell', { name: title, exact: true }) });
	}

	bookStock(title: string): Locator {
		return this.page.getByLabel(`Stock for ${title}`, { exact: true });
	}

	// Fills only the fields that are given, so validation cases can leave fields empty.
	async addBook(form: Partial<BookForm>): Promise<void> {
		if (form.title !== undefined) await this.titleInput.fill(form.title);
		if (form.author !== undefined) await this.authorInput.fill(form.author);
		if (form.genre !== undefined) await this.genreSelect.selectOption(form.genre);
		if (form.price !== undefined) await this.priceInput.fill(form.price);
		if (form.stock !== undefined) await this.stockInput.fill(form.stock);
		if (form.description !== undefined) await this.descriptionInput.fill(form.description);
		await this.waitForApi('POST', '/api/books', () => this.addBookButton.click());
	}

	// The stock is saved on "change", which fires when the input loses focus.
	async setStock(title: string, stock: number): Promise<void> {
		const input = this.bookStock(title);
		await input.fill(String(stock));
		await this.waitForApi('PATCH', /\/api\/books\/\d+$/, () => input.blur());
	}

	// "Delete" asks with a native confirm() dialog, answered on purpose (see OrderPage).
	async deleteBook(title: string, { confirm = true } = {}): Promise<void> {
		const button = this.page.getByRole('button', { name: `Delete ${title}`, exact: true });
		this.page.once('dialog', (dialog) => (confirm ? dialog.accept() : dialog.dismiss()));
		if (confirm) {
			await this.waitForApi('DELETE', /\/api\/books\/\d+$/, () => button.click());
		} else {
			await button.click();
		}
	}
}
