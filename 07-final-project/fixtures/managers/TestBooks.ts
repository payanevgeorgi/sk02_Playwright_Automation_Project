// TESTING: Test data manager for books: the test creates, the manager remembers and deletes.
//
// Tests never buy seeded books or count "all books": each test creates its own books with
// unique titles (buildBook) and exact stock, so parallel tests cannot change them.
//   const book = await testBooks.create({ price: 49.99, stock: 3 });   // API, as admin
//   testBooks.trackTitle(title);    // a book the UI created: delete it after the test too
import { parseResponse } from '../../api/parseResponse';
import type { Book, CreateBookInput } from '../../api/types';
import type { UserSession } from '../../api/UserSession';
import { buildBook } from '../../test-data/factories';

export class TestBooks {
	private readonly ids = new Set<number>();
	private readonly titles = new Set<string>();

	constructor(private readonly admin: UserSession) {}

	async create(overrides: Partial<CreateBookInput> = {}): Promise<Book> {
		const book = await parseResponse<Book>(await this.admin.books.create(buildBook(overrides)), 201, 'seed: create a book');
		this.ids.add(book.id);
		return book;
	}

	track(id: number): void {
		this.ids.add(id);
	}

	// For a book created through the admin UI: its id is unknown, the unique title is not.
	trackTitle(title: string): void {
		this.titles.add(title);
	}

	// Teardown. Deleting a book also removes it from every cart. 404 is fine: the test may
	// have deleted the book itself (F4).
	async cleanUp(): Promise<void> {
		for (const title of this.titles) {
			const response = await this.admin.books.list({ search: title });
			if (!response.ok()) continue;
			for (const book of (await response.json()) as Book[]) {
				if (book.title === title) this.ids.add(book.id);
			}
		}
		for (const id of this.ids) {
			const response = await this.admin.books.delete(id);
			if (![204, 404].includes(response.status())) {
				throw new Error(`cleanup: deleting book ${id} returned ${response.status()}`);
			}
		}
	}
}
