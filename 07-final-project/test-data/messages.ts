// TESTING: Texts the user sees (and the API returns), in one place.
//
// If the product team rewords a message, one line changes here, not every test that checks it.
// Functions build the messages that contain data (titles, ids, stock).

export const messages = {
	auth: {
		invalidCredentials: 'Invalid email or password',
		accountCreated: 'Account created. You can log in now.',
		loggedOut: 'You have been logged out',
		authenticationRequired: 'Authentication required',
		adminRequired: 'Admin role required',
		emailTaken: 'Email is already registered',
	},
	catalog: {
		noResults: 'No books match your search.',
		resultsCount: (count: number) => `${count} ${count === 1 ? 'book' : 'books'} found`,
		addedToCart: (title: string) => `"${title}" was added to your cart`,
		addedFromDetails: (quantity: number, title: string) => `${quantity} × "${title}" added to your cart`,
		inStock: (stock: number) => `${stock} in stock`,
		outOfStock: 'Out of stock',
	},
	cart: {
		empty: 'Your cart is empty.',
		updated: 'Cart updated',
		removed: (title: string) => `"${title}" was removed from your cart`,
		freeShipping: 'You get free shipping!',
		missingForFreeShipping: (amount: string) => `Add ${amount} more to get free shipping.`,
		quantityLimit: 'Quantity must be a whole number from 1 to 10',
		onlyLeftInStock: (stock: number, title: string) => `Only ${stock} left in stock for "${title}"`,
		outOfStock: (title: string) => `"${title}" is out of stock`,
	},
	checkout: {
		promoApplied: (code: string, percent: number) => `Promo code ${code} applied: ${percent}% off`,
		promoInvalid: 'Promo code is not valid',
		emptyCart: 'Your cart is empty',
		orderPlaced: 'Thank you! Your order has been placed.',
	},
	orders: {
		cancelled: (id: number) => `Order #${id} was cancelled`,
		alreadyCancelled: (id: number) => `Order ${id} is already cancelled`,
		notFound: (id: number) => `Order ${id} not found`,
		noOrders: 'You have not placed any orders yet.',
	},
	admin: {
		bookAdded: (title: string) => `Book "${title}" was added`,
		bookDeleted: (title: string) => `Book "${title}" was deleted`,
		stockChanged: (title: string, stock: number) => `Stock for "${title}" is now ${stock}`,
		accessDenied: 'Access denied. Only administrators can manage books.',
		bookNotFound: (id: number) => `Book ${id} not found`,
	},
	validation: {
		name: 'Name must be at least 2 characters',
		email: 'Email is not valid',
		password: 'Password must be at least 8 characters and contain a number',
		title: 'Title is required',
		author: 'Author is required',
		genre: 'Genre must be one of: Fiction, Fantasy, Science, History, Technology, Kids',
		price: 'Price must be a positive number',
		stock: 'Stock must be a whole number of 0 or more',
		fullName: 'Full name is required',
		address: 'Address is required',
		city: 'City is required',
		postcode: 'Postcode must be exactly 4 digits',
	},
} as const;
