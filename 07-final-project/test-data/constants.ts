// TESTING: Business constants and seeded reference data, defined once for the whole suite.
import type { Genre } from '../api/types';

// Every book a test creates gets this genre. Catalog tests that read the ORDER of seeded books
// use other genres (see SEEDED_BOOKS), so books created by parallel tests never change them.
export const TEST_BOOK_GENRE: Genre = 'Kids';

export const MAX_QUANTITY_PER_BOOK = 10;

export const PROMO_CODES = {
	welcome10: { code: 'WELCOME10', percent: 10 },
	bookworm20: { code: 'BOOKWORM20', percent: 20 },
} as const;

// Seeded books that the suite only READS. No test changes their stock, price or genre, so
// they are safe reference points for filter and sort checks while other tests run.
export const SEEDED_BOOKS = {
	dragonsOfTheNorth: { title: 'Dragons of the North', genre: 'Fantasy' },
	theSilentHarbor: { title: 'The Silent Harbor', genre: 'Fiction' },
} as const satisfies Record<string, { title: string; genre: Genre }>;

// A genre no test writes to: its books keep their seeded prices and ratings during the run.
export const READ_ONLY_GENRE: Genre = 'Fiction';
