// TESTING: Checkout ("/checkout"): shipping details, promo code, order summary, place the order.
import type { Locator, Page } from '@playwright/test';
import type { ShippingAddress } from '../api/types';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
	readonly fullNameInput: Locator;
	readonly addressInput: Locator;
	readonly cityInput: Locator;
	readonly postcodeInput: Locator;
	readonly placeOrderButton: Locator;
	readonly promoInput: Locator;
	readonly applyPromoButton: Locator;
	readonly itemCount: Locator;
	readonly subtotal: Locator;
	readonly discount: Locator;
	readonly shipping: Locator;
	readonly total: Locator;

	constructor(page: Page) {
		super(page);
		this.fullNameInput = page.getByLabel('Full name');
		this.addressInput = page.getByLabel('Address');
		this.cityInput = page.getByLabel('City');
		this.postcodeInput = page.getByLabel('Postcode');
		this.placeOrderButton = page.getByRole('button', { name: 'Place order' });
		this.promoInput = page.getByLabel('Promo code');
		this.applyPromoButton = page.getByRole('button', { name: 'Apply' });
		this.itemCount = page.getByTestId('item-count');
		this.subtotal = page.getByTestId('subtotal');
		this.discount = page.getByTestId('discount');
		this.shipping = page.getByTestId('shipping');
		this.total = page.getByTestId('total');
	}

	// Waits for the order summary, so a promo code applied next cannot race the first render.
	async open(): Promise<void> {
		await this.waitForApi('GET', '/api/cart', async () => {
			await this.page.goto('/checkout');
		});
		await this.total.waitFor();
	}

	// Checks the code, then reloads the summary (GET /api/cart?promo=...).
	async applyPromo(code: string): Promise<void> {
		await this.promoInput.fill(code);
		await this.waitForApi('GET', '/api/cart', () => this.applyPromoButton.click());
	}

	async fillShipping(shipping: Partial<ShippingAddress>): Promise<void> {
		if (shipping.fullName !== undefined) await this.fullNameInput.fill(shipping.fullName);
		if (shipping.address !== undefined) await this.addressInput.fill(shipping.address);
		if (shipping.city !== undefined) await this.cityInput.fill(shipping.city);
		if (shipping.postcode !== undefined) await this.postcodeInput.fill(shipping.postcode);
	}

	async placeOrder(shipping: Partial<ShippingAddress>): Promise<void> {
		await this.fillShipping(shipping);
		await this.waitForApi('POST', '/api/orders', () => this.placeOrderButton.click());
	}
}
