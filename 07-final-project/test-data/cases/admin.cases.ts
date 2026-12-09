// TESTING: Data-driven cases for book validation in the admin form (business case F2).
//
// The admin form sends exactly what is typed, so the cases use the raw text of each field.
import { messages } from '../messages';

export interface BookForm {
	title: string;
	author: string;
	genre: string;
	price: string;
	stock: string;
	description?: string;
}

export interface InvalidBookFormCase {
	name: string;
	form: Partial<BookForm>;
	error: string;
}

export const invalidBookForms: InvalidBookFormCase[] = [
	{
		name: 'an empty form lists every missing field',
		form: { title: '', author: '', genre: '', price: '', stock: '' },
		error: [
			messages.validation.title,
			messages.validation.author,
			messages.validation.genre,
			messages.validation.price,
			messages.validation.stock,
		].join('; '),
	},
	{ name: 'a price of 0', form: { price: '0' }, error: messages.validation.price },
	{ name: 'a negative stock', form: { stock: '-1' }, error: messages.validation.stock },
];
