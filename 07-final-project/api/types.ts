// TESTING: Request and response models of the BookNest REST API.
//
// Clients, fixtures, factories and tests all import from here. When the API changes, this file
// changes and the compiler points at every test that is affected.

export type Role = 'admin' | 'customer';

export const GENRES = ['Fiction', 'Fantasy', 'Science', 'History', 'Technology', 'Kids'] as const;
export type Genre = (typeof GENRES)[number];

export type SortOption = 'title' | 'price-asc' | 'price-desc' | 'rating';

export type OrderStatus = 'placed' | 'cancelled';

// ----- Auth -----
export interface Credentials {
	email: string;
	password: string;
}

export interface RegisterInput extends Credentials {
	name: string;
}

export interface User {
	id: number;
	name: string;
	email: string;
	role: Role;
}

export interface LoginResponse {
	token: string;
	user: User;
}

// ----- Catalog -----
export interface Book {
	id: number;
	title: string;
	author: string;
	genre: Genre;
	price: number;
	stock: number;
	inStock: boolean;
	rating: number;
	description: string;
}

export interface CreateBookInput {
	title: string;
	author: string;
	genre: Genre;
	price: number;
	stock: number;
	description?: string;
}

export type UpdateBookInput = Partial<CreateBookInput>;

export interface BookQuery {
	search?: string;
	genre?: Genre;
	sort?: SortOption;
}

export interface Promo {
	code: string;
	percent: number;
}

// ----- Cart and orders -----
export interface CartItemInput {
	bookId: number;
	quantity?: number;
}

export interface LineItem {
	bookId: number;
	title: string;
	price: number;
	quantity: number;
	lineTotal: number;
}

// The price fields shared by a cart and an order. One server function computes them both.
export interface PriceSummary {
	subtotal: number;
	discountPercent: number;
	discount: number;
	shipping: number;
	total: number;
}

export interface Cart extends PriceSummary {
	items: LineItem[];
	itemCount: number;
}

export interface ShippingAddress {
	fullName: string;
	address: string;
	city: string;
	postcode: string;
}

export interface PlaceOrderInput {
	shipping: ShippingAddress;
	promoCode?: string;
}

export interface Order extends PriceSummary {
	id: number;
	userId: number;
	status: OrderStatus;
	createdAt: string;
	shippingAddress: ShippingAddress;
	promoCode: string | null;
	items: LineItem[];
}

// Every error response: { "error": "message" }.
export interface ApiError {
	error: string;
}
