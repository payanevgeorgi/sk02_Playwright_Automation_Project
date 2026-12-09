// TESTING: Area D - checkout and pricing, in the browser.
//
// The cart is seeded through the API: what is under test here is the price summary and the
// checkout, not adding to the cart. Money is checked as the exact text the page shows; the
// expected values are computed by hand from the business rules (comments show the math).
import { test, expect } from '../../fixtures/ui.fixture';
import type { Order } from '../../api/types';
import { invalidShippingDetails, shippingBoundaries } from '../../test-data/cases/pricing.cases';
import { PROMO_CODES } from '../../test-data/constants';
import { buildShipping } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Checkout and pricing', () => {
	test('D1: a customer buys books end to end and gets a confirmation with the right items and total', async ({ page, customer, testBooks, cartPage, checkoutPage, orderPage }) => {
		const novel = await testBooks.create({ price: 12.5 });
		const comic = await testBooks.create({ price: 8.75 });
		await customer.addToCart(novel.id, 2);
		await customer.addToCart(comic.id, 1);
		const shipping = buildShipping();

		await cartPage.open();
		await cartPage.proceedToCheckout();
		await expect(checkoutPage.itemCount).toHaveText('3');
		await expect(checkoutPage.total).toHaveText('€38.74'); // 2 x 12.50 + 8.75 = 33.75, + 4.99 shipping

		await checkoutPage.placeOrder(shipping);

		await expect(page).toHaveURL(/\/orders\/\d+\?placed=1$/);
		await expect(orderPage.message).toHaveText(messages.checkout.orderPlaced);
		await expect(orderPage.status).toHaveText('placed');
		await expect(orderPage.items).toHaveCount(2);
		await expect(orderPage.item(novel.title)).toContainText('€25.00');
		await expect(orderPage.item(comic.title)).toContainText('€8.75');
		await expect(orderPage.subtotal).toHaveText('€33.75');
		await expect(orderPage.shipping).toHaveText('€4.99');
		await expect(orderPage.total).toHaveText('€38.74');
		await expect(orderPage.shippingAddress).toContainText(shipping.fullName);
		await expect(orderPage.shippingAddress).toContainText(`${shipping.postcode} ${shipping.city}`);

		// The confirmation shows what the server saved.
		const saved = (await (await customer.orders.get(orderPage.orderId())).json()) as Order;
		expect(saved).toMatchObject({ status: 'placed', subtotal: 33.75, shipping: 4.99, total: 38.74 });
	});

	// Data-driven: both sides of the €50.00 free-shipping boundary (pricing.cases.ts).
	for (const boundary of shippingBoundaries) {
		test(`D2: shipping at the free-shipping boundary - ${boundary.name}`, async ({ customer, testBooks, cartPage }) => {
			const book = await testBooks.create({ price: boundary.price });
			await customer.addToCart(book.id, boundary.quantity);

			await cartPage.open();

			await expect(cartPage.subtotal).toHaveText(boundary.subtotal);
			await expect(cartPage.shipping).toHaveText(boundary.shipping);
			await expect(cartPage.total).toHaveText(boundary.total);
			await expect(cartPage.shippingHint).toHaveText(boundary.hint);
		});
	}

	test('D3: a valid promo code reduces the price, in any letter case', async ({ customer, testBooks, checkoutPage }) => {
		const book = await testBooks.create({ price: 60 });
		await customer.addToCart(book.id, 1);
		const { code, percent } = PROMO_CODES.welcome10;

		await checkoutPage.open();
		await expect(checkoutPage.total).toHaveText('€60.00');

		await checkoutPage.applyPromo(code.toLowerCase());

		await expect(checkoutPage.message).toHaveText(messages.checkout.promoApplied(code, percent));
		await expect(checkoutPage.discount).toHaveText('-€6.00'); // 10% of 60.00
		await expect(checkoutPage.shipping).toHaveText('FREE'); // 54.00 is still >= 50.00
		await expect(checkoutPage.total).toHaveText('€54.00');
	});

	test('D3: an unknown promo code is rejected with a message and changes nothing', async ({ customer, testBooks, checkoutPage }) => {
		const book = await testBooks.create({ price: 60 });
		await customer.addToCart(book.id, 1);

		await checkoutPage.open();
		await checkoutPage.applyPromo('FREEBOOKS100');

		await expect(checkoutPage.message).toHaveText(messages.checkout.promoInvalid);
		await expect(checkoutPage.discount).toBeHidden();
		await expect(checkoutPage.subtotal).toHaveText('€60.00');
		await expect(checkoutPage.total).toHaveText('€60.00');
	});

	test('D4: a promo discount moves an order from free shipping back to paid shipping', async ({ customer, testBooks, checkoutPage, orderPage }) => {
		const book = await testBooks.create({ price: 55 });
		await customer.addToCart(book.id, 1);
		const { code, percent } = PROMO_CODES.bookworm20;

		await checkoutPage.open();
		await expect(checkoutPage.shipping).toHaveText('FREE'); // 55.00 >= 50.00

		await checkoutPage.applyPromo(code);
		await expect(checkoutPage.message).toHaveText(messages.checkout.promoApplied(code, percent));
		await expect(checkoutPage.discount).toHaveText('-€11.00'); // 20% of 55.00
		await expect(checkoutPage.shipping).toHaveText('€4.99'); // 44.00 < 50.00
		await expect(checkoutPage.total).toHaveText('€48.99'); // 44.00 + 4.99

		await checkoutPage.placeOrder(buildShipping());

		await expect(orderPage.discount).toHaveText('-€11.00');
		await expect(orderPage.shipping).toHaveText('€4.99');
		await expect(orderPage.total).toHaveText('€48.99');
	});

	// Data-driven: shipping details that must be refused (pricing.cases.ts).
	for (const invalid of invalidShippingDetails) {
		test(`D5: checkout refuses ${invalid.name}`, async ({ page, customer, testBooks, checkoutPage, header }) => {
			const book = await testBooks.create();
			await customer.addToCart(book.id, 1);

			await checkoutPage.open();
			await checkoutPage.placeOrder(buildShipping(invalid.shipping));

			await expect(checkoutPage.message).toHaveText(invalid.error);
			await expect(page).toHaveURL('/checkout');
			await expect(header.cartCount).toHaveText('1');
			const orders = (await (await customer.orders.list()).json()) as Order[];
			expect(orders).toEqual([]);
		});
	}

	test('D6: after a successful order the cart is empty and the stock of the bought book goes down', async ({ testBooks, customer, checkoutPage, cartPage, bookPage, header }) => {
		const book = await testBooks.create({ stock: 5 });
		await customer.addToCart(book.id, 2);

		await checkoutPage.open();
		await checkoutPage.placeOrder(buildShipping());
		await expect(header.cartCount).toHaveText('0');

		await cartPage.open();
		await expect(cartPage.emptyCart).toContainText(messages.cart.empty);

		await bookPage.open(book.id);
		await expect(bookPage.stock).toHaveText(messages.catalog.inStock(3)); // 5 - 2
	});
});
