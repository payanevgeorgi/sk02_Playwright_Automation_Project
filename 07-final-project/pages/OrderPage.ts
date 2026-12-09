// TESTING: Order details and confirmation ("/orders/:id"). A placed order can be cancelled.
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class OrderPage extends BasePage {
	readonly heading: Locator;
	readonly content: Locator;
	readonly status: Locator;
	readonly items: Locator;
	readonly subtotal: Locator;
	readonly discount: Locator;
	readonly shipping: Locator;
	readonly total: Locator;
	readonly shippingAddress: Locator;
	readonly cancelButton: Locator;

	constructor(page: Page) {
		super(page);
		this.heading = page.getByRole('heading', { level: 1 });
		this.content = page.getByRole('main');
		this.status = page.getByTestId('order-status');
		this.items = page.getByTestId('order-item');
		this.subtotal = page.getByTestId('subtotal');
		this.discount = page.getByTestId('discount');
		this.shipping = page.getByTestId('shipping');
		this.total = page.getByTestId('total');
		this.shippingAddress = page.getByTestId('shipping-address');
		this.cancelButton = page.getByRole('button', { name: 'Cancel order' });
	}

	async open(orderId: number): Promise<void> {
		await this.page.goto(`/orders/${orderId}`);
	}

	item(title: string): Locator {
		return this.items.filter({ has: this.page.getByRole('cell', { name: title, exact: true }) });
	}

	// The id of the order shown, read from the URL (/orders/1004?placed=1 -> 1004).
	orderId(): number {
		return Number(new URL(this.page.url()).pathname.split('/').pop());
	}

	// "Cancel order" asks with a native confirm() dialog. The dialog is answered ON PURPOSE:
	// `confirm: false` clicks "Cancel" in the dialog, and the order must stay placed.
	async cancelOrder({ confirm = true } = {}): Promise<void> {
		this.page.once('dialog', (dialog) => (confirm ? dialog.accept() : dialog.dismiss()));
		if (confirm) {
			await this.waitForApi('POST', /\/api\/orders\/\d+\/cancel$/, () => this.cancelButton.click());
		} else {
			await this.cancelButton.click();
		}
	}
}
