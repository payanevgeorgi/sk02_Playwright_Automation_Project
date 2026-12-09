// TESTING: Book details ("/books/:id"): description, price, stock, quantity, "Add to cart".
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class BookPage extends BasePage {
	readonly title: Locator;
	readonly price: Locator;
	readonly stock: Locator;
	readonly quantityInput: Locator;
	readonly addToCartButton: Locator;

	constructor(page: Page) {
		super(page);
		this.title = page.getByRole('heading', { level: 1 });
		this.price = page.getByTestId('book-price');
		this.stock = page.getByTestId('stock');
		this.quantityInput = page.getByLabel('Quantity');
		this.addToCartButton = page.getByRole('button', { name: 'Add to cart' });
	}

	async open(bookId: number): Promise<void> {
		await this.page.goto(`/books/${bookId}`);
	}

	async addToCart(quantity = 1): Promise<void> {
		await this.quantityInput.fill(String(quantity));
		await this.waitForApi('POST', '/api/cart/items', () => this.addToCartButton.click());
	}
}
