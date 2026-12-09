// TESTING: "My orders" ("/orders"): the logged-in customer's order history.
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class OrdersPage extends BasePage {
	readonly heading: Locator;
	readonly rows: Locator;
	readonly noOrders: Locator;

	constructor(page: Page) {
		super(page);
		this.heading = page.getByRole('heading', { name: 'My orders' });
		this.rows = page.getByTestId('order-row');
		this.noOrders = page.getByTestId('no-orders');
	}

	async open(): Promise<void> {
		await this.page.goto('/orders');
	}

	// One row, found by the link "#<id>" in its first cell.
	row(orderId: number): Locator {
		return this.rows.filter({ has: this.page.getByRole('link', { name: `#${orderId}`, exact: true }) });
	}

	status(orderId: number): Locator {
		return this.row(orderId).getByTestId('order-status');
	}

	async openOrder(orderId: number): Promise<void> {
		await this.row(orderId).getByRole('link', { name: `#${orderId}`, exact: true }).click();
	}
}
