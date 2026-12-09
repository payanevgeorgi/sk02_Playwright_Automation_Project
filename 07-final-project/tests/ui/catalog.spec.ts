// TESTING: Area B - finding books, in the browser.
//
// Searching anyone can do, so the browser is a guest. Tests that need a predictable result
// create their own book with a unique title; filter and sort checks use seeded books that no
// test changes (READ_ONLY_GENRE, SEEDED_BOOKS), so parallel tests cannot disturb them.
import { test, expect } from '../../fixtures/ui.fixture';
import type { Book, SortOption } from '../../api/types';
import { READ_ONLY_GENRE, SEEDED_BOOKS } from '../../test-data/constants';
import { uniqueId } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.use({ role: 'guest' });

test.describe('Finding books', () => {
	test('B1: searching by part of a title or by the author shows only the matching book', async ({ testBooks, catalogPage }) => {
		const token = uniqueId();
		const book = await testBooks.create({ title: `The Lost Atlas ${token}`, author: `Vera Nightingale ${token}` });

		await catalogPage.open();

		await test.step('part of the title', async () => {
			await catalogPage.search(`atlas ${token}`);
			await expect(catalogPage.resultsCount).toHaveText(messages.catalog.resultsCount(1));
			await expect(catalogPage.bookCards).toHaveCount(1);
			await expect(catalogPage.bookCard(book.title)).toBeVisible();
		});

		await test.step('the author', async () => {
			await catalogPage.search(`Nightingale ${token}`);
			await expect(catalogPage.resultsCount).toHaveText(messages.catalog.resultsCount(1));
			await expect(catalogPage.bookCards).toHaveCount(1);
			await expect(catalogPage.bookCard(book.title)).toContainText(`by ${book.author}`);
		});
	});

	test('B2: filtering by genre shows only books of that genre', async ({ page, catalogPage }) => {
		const { dragonsOfTheNorth, theSilentHarbor } = SEEDED_BOOKS;

		await catalogPage.open();
		await catalogPage.filterByGenre(dragonsOfTheNorth.genre);

		await expect(page).toHaveURL(new RegExp(`genre=${dragonsOfTheNorth.genre}`));
		await expect(catalogPage.bookCard(dragonsOfTheNorth.title)).toBeVisible();
		await expect(catalogPage.bookCard(theSilentHarbor.title)).toBeHidden();
		await expect(catalogPage.booksOutsideGenre(dragonsOfTheNorth.genre)).toHaveCount(0);
	});

	// Data-driven: the UI order must match the business rule, computed here from the API data.
	const sortCases: { label: string; sort: SortOption; expectedOrder: (a: Book, b: Book) => number }[] = [
		{ label: 'Price: low to high', sort: 'price-asc', expectedOrder: (a, b) => a.price - b.price },
		{ label: 'Price: high to low', sort: 'price-desc', expectedOrder: (a, b) => b.price - a.price },
		{ label: 'Best rated', sort: 'rating', expectedOrder: (a, b) => b.rating - a.rating },
	];

	for (const { label, sort, expectedOrder } of sortCases) {
		test(`B3: sorting by "${label}" orders the books correctly`, async ({ page, guestApi, catalogPage }) => {
			const books = (await (await guestApi.books.list({ genre: READ_ONLY_GENRE })).json()) as Book[];
			const expectedTitles = [...books].sort(expectedOrder).map((book) => book.title);

			await catalogPage.open({ genre: READ_ONLY_GENRE });
			await catalogPage.sortBy(label);

			await expect(page).toHaveURL(new RegExp(`sort=${sort}`));
			await expect(catalogPage.bookTitles).toHaveText(expectedTitles);
		});
	}

	test('B4: a search with no matches tells the user nothing was found', async ({ catalogPage }) => {
		await catalogPage.open();
		await catalogPage.search(`no-such-book-${uniqueId()}`);

		await expect(catalogPage.bookList).toHaveText(messages.catalog.noResults);
		await expect(catalogPage.resultsCount).toHaveText(messages.catalog.resultsCount(0));
		await expect(catalogPage.bookCards).toHaveCount(0);
	});

	test('B5: a link with filters in the URL opens the catalog with those filters applied', async ({ testBooks, catalogPage }) => {
		const book = await testBooks.create();

		await catalogPage.open({ search: book.title, genre: book.genre, sort: 'price-desc' });

		await expect(catalogPage.searchInput).toHaveValue(book.title);
		await expect(catalogPage.genreSelect).toHaveValue(book.genre);
		await expect(catalogPage.sortSelect).toHaveValue('price-desc');
		await expect(catalogPage.resultsCount).toHaveText(messages.catalog.resultsCount(1));
		await expect(catalogPage.bookCard(book.title)).toBeVisible();
	});

	test('B6: an out-of-stock book is clearly marked and cannot be added to the cart', async ({ page, testBooks, catalogPage, bookPage }) => {
		const book = await testBooks.create({ stock: 0 });

		await catalogPage.open({ search: book.title });
		await expect(catalogPage.outOfStockBadge(book.title)).toBeVisible();
		await expect(catalogPage.addToCartButton(book.title)).toBeDisabled();

		await catalogPage.openBook(book.title);
		await expect(page).toHaveURL(`/books/${book.id}`);
		await expect(bookPage.stock).toHaveText(messages.catalog.outOfStock);
		await expect(bookPage.addToCartButton).toBeDisabled();
		await expect(bookPage.quantityInput).toBeDisabled();
	});
});
