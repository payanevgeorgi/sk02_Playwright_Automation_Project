// TESTING: Builders for unique test data.
//
// Every call returns NEW values (randomUUID), so tests running in parallel, in other shards
// or with --repeat-each never see each other's customers or books. A test overrides only the
// fields it cares about:
//   buildBook()                          -> a valid book in the test genre
//   buildBook({ price: 49.99, stock: 0 }) -> the same, with the values the test is about
import { randomUUID } from 'node:crypto';
import type { CreateBookInput, RegisterInput, ShippingAddress } from '../api/types';
import type { BookForm } from './cases/admin.cases';
import { TEST_BOOK_GENRE } from './constants';

// A short unique token, readable in titles and in the HTML report.
export function uniqueId(): string {
	return randomUUID().replaceAll('-', '').slice(0, 12);
}

export function buildCustomer(overrides: Partial<RegisterInput> = {}): RegisterInput {
	const id = uniqueId();
	return {
		name: `Test Customer ${id}`,
		// Lower case on purpose: the server stores emails in lower case.
		email: `customer.${id}@booknest.test`,
		// At least 8 characters and a number (registration rule).
		password: `Secret-${id}-1`,
		...overrides,
	};
}

export function buildBook(overrides: Partial<CreateBookInput> = {}): CreateBookInput {
	const id = uniqueId();
	return {
		title: `Test Book ${id}`,
		author: `Author ${id}`,
		genre: TEST_BOOK_GENRE,
		price: 12.5,
		stock: 10,
		description: 'Created by a Playwright test and deleted after it.',
		...overrides,
	};
}

// The same book as buildBook(), as the text typed into the admin form.
export function buildBookForm(overrides: Partial<BookForm> = {}): BookForm {
	const book = buildBook();
	return {
		title: book.title,
		author: book.author,
		genre: book.genre,
		price: String(book.price),
		stock: String(book.stock),
		description: book.description,
		...overrides,
	};
}

export function buildShipping(overrides: Partial<ShippingAddress> = {}): ShippingAddress {
	return {
		fullName: 'Maria Tester',
		address: '1 Vitosha Blvd',
		city: 'Sofia',
		postcode: '1000',
		...overrides,
	};
}
