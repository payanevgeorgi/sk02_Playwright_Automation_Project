// TESTING: Data-driven cases for shipping, promo codes and checkout validation.
//
// Where the expected money values come from: the README business rules, computed by hand.
//   shipping €4.99, FREE when (subtotal - discount) >= €50.00, discount rounded to the cent.
// They are written out as the exact text the page shows, so a test compares strings, not floats.
import type { ShippingAddress } from '../../api/types';
import { messages } from '../messages';

// ----- D2: both sides of the free-shipping boundary -----
export interface ShippingBoundaryCase {
	name: string;
	price: number;
	quantity: number;
	subtotal: string;
	shipping: string;
	total: string;
	hint: string;
}

export const shippingBoundaries: ShippingBoundaryCase[] = [
	{
		name: '1 cent below the threshold pays shipping',
		price: 49.99, // 1 x 49.99 = 49.99 < 50.00
		quantity: 1,
		subtotal: '€49.99',
		shipping: '€4.99',
		total: '€54.98', // 49.99 + 4.99
		hint: messages.cart.missingForFreeShipping('€0.01'),
	},
	{
		name: 'exactly the threshold ships for free',
		price: 25, // 2 x 25.00 = 50.00
		quantity: 2,
		subtotal: '€50.00',
		shipping: 'FREE',
		total: '€50.00',
		hint: messages.cart.freeShipping,
	},
	{
		name: '1 cent above the threshold ships for free',
		price: 16.67, // 3 x 16.67 = 50.01
		quantity: 3,
		subtotal: '€50.01',
		shipping: 'FREE',
		total: '€50.01',
		hint: messages.cart.freeShipping,
	},
];

// ----- D5: shipping details that checkout must refuse -----
export interface InvalidShippingCase {
	name: string;
	shipping: Partial<ShippingAddress>;
	error: string;
}

export const invalidShippingDetails: InvalidShippingCase[] = [
	{
		name: 'all fields empty',
		shipping: { fullName: '', address: '', city: '', postcode: '' },
		error: [messages.validation.fullName, messages.validation.address, messages.validation.city, messages.validation.postcode].join('; '),
	},
	{ name: 'a city of only spaces', shipping: { city: '   ' }, error: messages.validation.city },
	{ name: 'a postcode with 3 digits', shipping: { postcode: '100' }, error: messages.validation.postcode },
	{ name: 'a postcode with a letter', shipping: { postcode: '10A0' }, error: messages.validation.postcode },
];
