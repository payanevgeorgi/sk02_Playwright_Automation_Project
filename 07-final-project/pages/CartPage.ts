// TESTING: The cart ("/cart"): quantities, remove, subtotal, shipping, total, free-shipping hint.
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
	readonly rows: Locator;
	readonly subtotal: Locator;
	readonly shipping: Locator;
	readonly total: Locator;
	readonly shippingHint: Locator;
	readonly emptyCart: Locator;
	readonly checkoutLink: Locator;

	constructor(page: Page) {
		super(page);
		this.rows = page.getByTestId('cart-row');
		this.subtotal = page.getByTestId('subtotal');
		this.shipping = page.getByTestId('shipping');
		this.total = page.getByTestId('total');
		this.shippingHint = page.getByTestId('shipping-hint');
		this.emptyCart = page.getByTestId('empty-cart');
		this.checkoutLink = page.getByRole('link', { name: 'Proceed to checkout' });
	}

	async open(): Promise<void> {
		await this.page.goto('/cart');
	}

	row(title: string): Locator {
		return this.rows.filter({ has: this.page.getByRole('cell', { name: title, exact: true }) });
	}

	quantityInput(title: string): Locator {
		return this.page.getByLabel(`Quantity for ${title}`, { exact: true });
	}

	lineTotal(title: string): Locator {
		return this.row(title).getByTestId('line-total');
	}

	// The cart saves a quantity on the input's "change" event, which fires when it loses focus.
	async setQuantity(title: string, quantity: number): Promise<void> {
		const input = this.quantityInput(title);
		await input.fill(String(quantity));
		await this.waitForApi('PATCH', /\/api\/cart\/items\/\d+$/, () => input.blur());
	}

	async remove(title: string): Promise<void> {
		await this.waitForApi('DELETE', /\/api\/cart\/items\/\d+$/, () =>
			this.page.getByRole('button', { name: `Remove ${title}`, exact: true }).click(),
		);
	}

	async proceedToCheckout(): Promise<void> {
		await this.checkoutLink.click();
	}
}
