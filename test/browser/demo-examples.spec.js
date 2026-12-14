import { expect, test } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

test('sorting survives presentation changes without reconnecting or replacing the table enhancement', async ({
	page,
}) => {
	await serveDemo(page, { tabs: true });
	await page.goto('http://code-demo.test/demo/index.html');
	const shell = page.locator('#employee-directory [data-demo-tabs]');
	await expect(shell).toHaveAttribute('data-layout', 'tabs');
	await shell.getByRole('tab', { name: 'Live example', exact: true }).click();
	const host = shell.locator('table-sortable');
	const button = host.getByRole('button', { name: 'Age', exact: true });
	await expect(button).toBeVisible();
	await host.evaluate((element) => {
		const table = element.querySelector('table');
		const buttons = [...table.querySelectorAll('thead button')];
		const descriptions = [
			...table.querySelectorAll('.table-sortable-description'),
		];
		const protectedNodes = [element, table, ...buttons, ...descriptions];
		const state = {
			host: element,
			table,
			buttons,
			descriptions,
			rows: [...table.querySelectorAll('tbody tr')],
			directions: [],
			removed: 0,
		};
		window.sortableDemoState = state;
		element.addEventListener('table-sortable:sort', (event) => {
			state.directions.push(event.detail.direction);
		});
		state.observer = new MutationObserver((records) => {
			for (const record of records) {
				for (const removed of record.removedNodes) {
					if (
						protectedNodes.some(
							(node) =>
								removed === node || removed.contains(node),
						)
					) {
						state.removed++;
					}
				}
			}
		});
		state.observer.observe(document.body, {
			childList: true,
			subtree: true,
		});
	});

	await button.focus();
	await button.press('Enter');
	await expect(button).toBeFocused();
	await expect(host.locator('th').nth(1)).toHaveAttribute(
		'aria-sort',
		'ascending',
	);
	const ascending = await host.locator('tbody tr').allTextContents();
	for (const presentation of ['linear', 'tabs']) {
		await shell.evaluate((element, value) => {
			element.presentation = value;
		}, presentation);
		await expect(shell).toHaveAttribute('data-layout', presentation);
		await expect(button).toBeFocused();
		await expect(host.locator('tbody tr')).toHaveText(ascending);
	}

	const toggle = page.getByRole('button', {
		name: 'Use tabs for examples',
		exact: true,
	});
	for (const pressed of ['false', 'true']) {
		await toggle.focus();
		await toggle.press('Enter');
		await expect(toggle).toHaveAttribute('aria-pressed', pressed);
		await expect(toggle).toBeFocused();
		await expect(button).toBeVisible();
		await expect(host.locator('tbody tr')).toHaveText(ascending);
		await expect(host.locator('th').nth(1)).toHaveAttribute(
			'aria-sort',
			'ascending',
		);
	}
	await button.focus();
	await button.press('Space');
	await expect(button).toBeFocused();
	await expect(host.locator('th').nth(1)).toHaveAttribute(
		'aria-sort',
		'descending',
	);
	await expect(host.locator('tbody tr')).toHaveText([...ascending].reverse());
	expect(
		await host.evaluate((element) => {
			const state = window.sortableDemoState;
			const sameNodes = (selector, nodes) => {
				const current = [...element.querySelectorAll(selector)];
				return (
					current.length === nodes.length &&
					current.every((node, index) => node === nodes[index])
				);
			};
			state.observer.disconnect();
			return {
				host: element === state.host,
				table: element.querySelector('table') === state.table,
				buttons: sameNodes('thead button', state.buttons),
				descriptions: sameNodes(
					'.table-sortable-description',
					state.descriptions,
				),
				rows: [...element.querySelectorAll('tbody tr')].every((row) =>
					state.rows.includes(row),
				),
				directions: state.directions,
				removed: state.removed,
			};
		}),
	).toEqual({
		host: true,
		table: true,
		buttons: true,
		descriptions: true,
		rows: true,
		directions: ['asc', 'desc'],
		removed: 0,
	});
});

test('a table sorted before tabs load keeps its enhancement, state, and focus when tabs arrive', async ({
	page,
}) => {
	await serveDemo(page, { tabs: true });
	let releaseTabs;
	const ready = new Promise((resolve) => {
		releaseTabs = resolve;
	});
	const moduleURL =
		'https://cdn.jsdelivr.net/npm/@aarongustafson/tabbed-interface@3.2.0/define.js';
	await page.route(moduleURL, async (route) => {
		await ready;
		await route.fallback();
	});
	const requested = page.waitForRequest(moduleURL);
	try {
		await page.goto('http://code-demo.test/demo/index.html', {
			waitUntil: 'domcontentloaded',
		});
		await requested;
		const shell = page.locator('#employee-directory [data-demo-tabs]');
		await expect(shell).toHaveAttribute('presentation', 'linear');
		const host = shell.locator('table-sortable');
		const button = host.getByRole('button', { name: 'Age', exact: true });
		await expect(button).toBeVisible();
		await host.evaluate((element) => {
			const table = element.querySelector('table');
			const nodes = [
				element.closest('[data-demo-tabs]'),
				element,
				table,
				...table.querySelectorAll('thead button'),
				...table.querySelectorAll('.table-sortable-description'),
			];
			const state = { nodes, directions: [], removed: 0 };
			window.earlySortableState = state;
			element.addEventListener('table-sortable:sort', (event) => {
				state.directions.push(event.detail.direction);
			});
			state.observer = new MutationObserver((records) => {
				for (const record of records) {
					for (const removed of record.removedNodes) {
						if (
							nodes.some(
								(node) =>
									removed === node || removed.contains(node),
							)
						) {
							state.removed++;
						}
					}
				}
			});
			state.observer.observe(document.body, {
				childList: true,
				subtree: true,
			});
		});
		await button.click();
		await button.focus();
		await expect(button).toHaveAccessibleDescription(
			'sorted ascending. Click to sort descending',
		);
		await expect(host.locator('th').nth(1)).toHaveAttribute(
			'aria-sort',
			'ascending',
		);
		const ascending = await host.locator('tbody tr').allTextContents();
		expect(
			await page.evaluate(() => window.earlySortableState.directions),
		).toEqual(['asc']);
		expect(
			await page.evaluate(
				() => customElements.get('tabbed-interface') === undefined,
			),
		).toBe(true);

		releaseTabs();
		await expect(shell).toHaveAttribute('data-layout', 'tabs');
		await expect(
			shell.getByRole('tab', { name: 'Live example', exact: true }),
		).toHaveAttribute('aria-selected', 'true');
		await expect(button).toBeFocused();
		await expect(button).toHaveAccessibleDescription(
			'sorted ascending. Click to sort descending',
		);
		await expect(host.locator('th').nth(1)).toHaveAttribute(
			'aria-sort',
			'ascending',
		);
		await expect(host.locator('tbody tr')).toHaveText(ascending);
		expect(
			await page.evaluate(() => window.earlySortableState.directions),
		).toEqual(['asc']);
		await button.press('Space');
		await expect(button).toBeFocused();
		await expect(host.locator('th').nth(1)).toHaveAttribute(
			'aria-sort',
			'descending',
		);
		await expect(host.locator('tbody tr')).toHaveText(
			[...ascending].reverse(),
		);
		expect(
			await host.evaluate((element) => {
				const state = window.earlySortableState;
				const current = [
					element.closest('[data-demo-tabs]'),
					element,
					element.querySelector('table'),
					...element.querySelectorAll('thead button'),
					...element.querySelectorAll('.table-sortable-description'),
				];
				state.observer.disconnect();
				return {
					sameNodes:
						current.length === state.nodes.length &&
						current.every(
							(node, index) => node === state.nodes[index],
						),
					directions: state.directions,
					removed: state.removed,
				};
			}),
		).toEqual({
			sameNodes: true,
			directions: ['asc', 'desc'],
			removed: 0,
		});
	} finally {
		releaseTabs();
	}
});

for (const name of ['index', 'esm', 'unpkg']) {
	test(`${name}: every individual example has a unique, navigable fragment`, async ({
		page,
	}) => {
		// Fragment destinations and native fallback don't depend on either CDN.
		await page.route('https://**/*', (route) => route.abort());
		await page.goto(`/demo/${name}.html`);
		const examples = await page
			.locator('.code-demo-pair')
			.evaluateAll((pairs) =>
				pairs.map((pair) => {
					const block = pair.closest('.demo-section');
					return {
						id: block?.id,
						hasHeading: Boolean(block?.querySelector('h2, h3')),
						pairs: block?.querySelectorAll('.code-demo-pair')
							.length,
					};
				}),
			);
		expect(examples.length).toBeGreaterThan(0);
		for (const example of examples) {
			expect(
				example.id,
				'Link to the individual example, not its group',
			).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/);
			expect(example.hasHeading).toBe(true);
			expect(example.pairs).toBe(1);
			const destination = page.locator(`[id="${example.id}"]`);
			await expect(destination).toHaveCount(1);
			await page.goto(`/demo/${name}.html#${example.id}`);
			await expect(destination).toBeInViewport();
		}
		const ids = await page
			.locator('[id]')
			.evaluateAll((nodes) => nodes.map((node) => node.id));
		expect(new Set(ids).size).toBe(ids.length);
	});
}

test('the visible event result follows keyboard sorts without a second live announcement', async ({
	page,
}) => {
	await page.route('https://**/*', (route) => route.abort());
	await page.goto('/demo/index.html#sort-event-listener');
	const host = page.locator('#event-demo');
	const button = host.getByRole('button', { name: 'Value', exact: true });
	await button.focus();
	await button.press('Enter');
	await expect(button).toBeFocused();
	await expect(host.locator('th').nth(1)).toHaveAttribute(
		'aria-sort',
		'ascending',
	);
	await expect(page.locator('#event-messages > div').first()).toHaveText(
		'[1] Sorted by "Value" (column 1) in ascending order',
	);
	await button.press('Space');
	await expect(button).toBeFocused();
	await expect(page.locator('#event-messages > div').first()).toHaveText(
		'[2] Sorted by "Value" (column 1) in descending order',
	);
	await expect(
		page.locator(
			'#event-log [aria-live], #event-log [role="status"], #event-log [role="log"]',
		),
	).toHaveCount(0);
	for (let count = 0; count < 6; count += 1) await button.press('Enter');
	await expect(page.locator('#event-messages > div')).toHaveCount(5);
});
