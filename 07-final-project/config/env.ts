// TESTING: The ONE place that knows where BookNest runs and which accounts exist.
//
// Tests, fixtures and playwright.config.ts import from here, so pointing the suite at another
// server or another admin account never means editing a test:
//
//   BASE_URL=https://staging.booknest.example npm run test:final   (webServer is then skipped)
//   PORT=4000 npm run test:final                                    (local server on another port)
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run test:final           (other credentials)
//
// The defaults are the DEMO accounts documented in the assignment README. They are not
// secrets: the app creates them in memory on every start.
import type { Credentials } from '../api/types';

export const PORT = Number(process.env.PORT ?? 3003);

// Origin only, no path: page.goto('/cart') and request.get('/api/cart') both build on it.
export const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

// True when the suite runs against a server it did not start (no webServer).
export const USES_EXTERNAL_SERVER = Boolean(process.env.BASE_URL);

export const accounts = {
	admin: {
		email: process.env.ADMIN_EMAIL ?? 'admin@booknest.test',
		password: process.env.ADMIN_PASSWORD ?? 'Admin123!',
	},
} satisfies Record<string, Credentials>;

// Keys the BookNest frontend uses in localStorage for the session (see app/public/app.js).
// Fixtures use them to build a logged-in storageState without clicking through the login form.
export const SESSION_STORAGE_KEYS = {
	token: 'booknest.token',
	user: 'booknest.user',
} as const;
