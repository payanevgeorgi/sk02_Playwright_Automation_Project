// TESTING: Area E - orders, in the browser.
//
// Orders are placed through the API (seeding); the tests check what the customer sees and does
// with them in "My orders" and on the order page.
import { test, expect } from '../../fixtures/ui.fixture';
import { buildShipping } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Orders', () => {
	test('E1: placed orders appear in "My orders", newest first, with status and total', async ({ customer, testBooks, ordersPage }) => {
		const book = await testBooks.create({ price: 12.5 });
		await customer.addToCart(book.id, 2);
		const firstOrder = await customer.placeOrder({ shipping: buildShipping() });
		await customer.addToCart(book.id, 3);
		const secondOrder = await customer.placeOrder({ shipping: buildShipping() });

		await ordersPage.open();

		await expect(ordersPage.rows).toHaveCount(2);
		await expect(ordersPage.status(firstOrder.id)).toHaveText('placed');
		await expect(ordersPage.row(firstOrder.id)).toContainText('€29.99'); // 2 x 12.50 + 4.99
		await expect(ordersPage.status(secondOrder.id)).toHaveText('placed');
		await expect(ordersPage.row(secondOrder.id)).toContainText('€42.49'); // 3 x 12.50 + 4.99
		// Newest first: the first row is the second order.
		await expect(ordersPage.rows.first()).toContainText(`#${secondOrder.id}`);
	});

	test('E2: a customer cancels a placed order, the status changes and the books go back into stock', async ({ customer, testBooks, orderPage, ordersPage }) => {
		const book = await testBooks.create({ stock: 5 });
		await customer.addToCart(book.id, 2);
		const order = await customer.placeOrder({ shipping: buildShipping() });
		expect((await customer.getBook(book.id)).stock).toBe(3);

		await orderPage.open(order.id);

		await test.step('answering "Cancel" in the confirm dialog keeps the order', async () => {
			await orderPage.cancelOrder({ confirm: false });
			await expect(orderPage.status).toHaveText('placed');
			await expect(orderPage.cancelButton).toBeVisible();
		});

		await test.step('answering "OK" cancels it', async () => {
			await orderPage.cancelOrder();
			await expect(orderPage.message).toHaveText(messages.orders.cancelled(order.id));
			await expect(orderPage.status).toHaveText('cancelled');
			// E3: a cancelled order offers no second cancel.
			await expect(orderPage.cancelButton).toBeHidden();
		});

		expect((await customer.getBook(book.id)).stock).toBe(5);

		await ordersPage.open();
		await expect(ordersPage.status(order.id)).toHaveText('cancelled');
	});

	test("E4: a customer cannot see another customer's order", async ({ accounts, testBooks, orderPage, ordersPage }) => {
		const book = await testBooks.create();
		const otherCustomer = await accounts.newCustomer();
		await otherCustomer.addToCart(book.id, 1);
		const foreignOrder = await otherCustomer.placeOrder({ shipping: buildShipping({ fullName: 'Someone Else' }) });

		await orderPage.open(foreignOrder.id);

		await expect(orderPage.heading).toHaveText('Order not found');
		await expect(orderPage.content).toContainText(messages.orders.notFound(foreignOrder.id));
		await expect(orderPage.shippingAddress).toBeHidden();

		await ordersPage.open();
		await expect(ordersPage.noOrders).toHaveText(messages.orders.noOrders);
	});
});
