// TESTING: Playwright config of the BookNest test framework (final project).
//
// Run from the repository root:
//   npm run test:final                            everything: api + chrome + firefox
//   npm run test:final -- --project=chrome        UI tests in Google Chrome only
//   npm run test:final -- --project=firefox       UI tests in Firefox only
//   npm run test:final -- --project=api           API tests only
//   npm run test:final -- --shard=1/2             first half (and --shard=2/2 for the second)
//   BASE_URL=http://host:port npm run test:final  against a server that is already running
import { defineConfig, devices } from '@playwright/test';
import { BASE_URL, PORT, USES_EXTERNAL_SERVER } from './config/env';

export default defineConfig({
	testDir: './tests',

	timeout: 30_000,
	expect: { timeout: 5_000 },

	// Every test creates its own data, so ALL tests (also the ones inside one file) may run
	// at the same time, in any order, in any shard.
	fullyParallel: true,
	// On CI: fail if a focused (only) test was committed, retry twice, use a fixed worker count.
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 2 : undefined,

	// Paths are relative to this file, so the generated folders stay inside the project folder
	// (and are git-ignored). Open the report with: npm run report:final
	reporter: [['html', { outputFolder: './playwright-report', open: 'never', title: 'BookNest test report' }], ['list']],
	outputDir: './test-results',

	use: {
		baseURL: BASE_URL,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure',
	},

	// Playwright starts BookNest before the tests and stops it afterwards. The command runs
	// in this folder. A server that is already running locally is reused (not on CI). With
	// BASE_URL set, the suite tests that server and starts nothing.
	webServer: USES_EXTERNAL_SERVER
		? undefined
		: {
				command: 'node app/server.mjs',
				url: `${BASE_URL}/api/health`,
				reuseExistingServer: !process.env.CI,
				env: { PORT: String(PORT) },
				timeout: 30_000,
			},

	projects: [
		// API tests use only `request`: no browser, and they run ONCE, not once per browser.
		{ name: 'api', testDir: './tests/api' },

		// The same UI specs in two browser engines. Tests never choose the browser.
		{
			name: 'chrome',
			testDir: './tests/ui',
			// The installed Google Chrome. If missing: npx playwright install chrome
			use: { ...devices['Desktop Chrome'], channel: 'chrome' },
		},
		{
			name: 'firefox',
			testDir: './tests/ui',
			use: { ...devices['Desktop Firefox'] },
			// At most 2 Firefox processes at the same time. On Windows, several headless Firefox
			// instances that use localStorage at once (BookNest keeps its session there) sometimes
			// never send a page's fetch() request, so a test hangs until its timeout. This was
			// reproduced outside the suite, without the app's code involved. The tests still run
			// in parallel; Chrome and the API project keep the full worker count.
			workers: 2,
		},
	],
});
