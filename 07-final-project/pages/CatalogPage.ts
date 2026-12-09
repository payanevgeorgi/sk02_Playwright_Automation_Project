// TESTING: The catalog ("/"): search, genre filter, sort, book cards and "Add to cart".
import type { Locator, Page } from '@playwright/test';
import type { BookQuery } from '../api/types';
import { BasePage } from './BasePage';

export class CatalogPage extends BasePage {
	readonly searchInput: Locator;
	readonly genreSelect: Locator;
	readonly sortSelect: Locator;
	readonly searchButton: Locator;
	readonly resultsCount: Locator;
	readonly bookCards: Locator;
	// The title of every listed book, top to bottom (for order checks).
	readonly bookTitles: Locator;
	readonly bookList: Locator;

	constructor(page: Page) {
		super(page);
		this.searchInput = page.getByRole('searchbox');
		this.genreSelect = page.getByLabel('Genre');
		this.sortSelect = page.getByLabel('Sort by');
		this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
		this.resultsCount = page.getByTestId('results-count');
		this.bookCards = page.getByTestId('book-card');
		this.bookTitles = this.bookCards.getByRole('heading');
		this.bookList = page.getByRole('list', { name: 'Books' });
	}

	// Filters can be passed as URL parameters: open({ genre: 'Fantasy', sort: 'price-asc' })
	// opens /?genre=Fantasy&sort=price-asc (business case B5).
	async open(filters: BookQuery = {}): Promise<void> {
		const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== undefined));
		await this.waitForApi('GET', '/api/books', async () => {
			await this.page.goto(query.size ? `/?${query}` : '/');
		});
	}

	// ----- Locators for one book, found by its exact title -----

	bookCard(title: string): Locator {
		return this.bookCards.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) });
	}

	bookLink(title: string): Locator {
		return this.bookCard(title).getByRole('link', { name: title, exact: true });
	}

	bookPrice(title: string): Locator {
		return this.bookCard(title).getByTestId('book-price');
	}

	// In-stock cards have a button labelled "Add <title> to cart"; out-of-stock cards have a
	// disabled "Add to cart" button instead.
	addToCartButton(title: string): Locator {
		return this.bookCard(title).getByRole('button', { name: /Add .*to cart/ });
	}

	outOfStockBadge(title: string): Locator {
		return this.bookCard(title).getByText('Out of stock', { exact: true });
	}

	// Cards whose text does not mention the genre: none should be left after filtering by it.
	booksOutsideGenre(genre: string): Locator {
		return this.bookCards.filter({ hasNotText: genre });
	}

	// ----- Actions -----

	async search(term: string): Promise<void> {
		await this.searchInput.fill(term);
		await this.waitForApi('GET', '/api/books', () => this.searchButton.click());
	}

	async filterByGenre(genre: string): Promise<void> {
		await this.waitForApi('GET', '/api/books', async () => {
			await this.genreSelect.selectOption({ label: genre });
		});
	}

	async sortBy(optionLabel: string): Promise<void> {
		await this.waitForApi('GET', '/api/books', async () => {
			await this.sortSelect.selectOption({ label: optionLabel });
		});
	}

	async addToCart(title: string): Promise<void> {
		await this.waitForApi('POST', '/api/cart/items', () => this.addToCartButton(title).click());
	}

	async openBook(title: string): Promise<void> {
		await this.bookLink(title).click();
	}
}
