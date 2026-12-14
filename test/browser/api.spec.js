import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.route('**/api-fixture.html', (route) =>
		route.fulfill({
			contentType: 'text/html',
			body: '<!doctype html><html lang="en"><title>Table API fixture</title><body></body></html>',
		}),
	);
	await page.goto('/api-fixture.html');
});

test('detached upgrade immediately replays primitive properties without enhancing markup or emitting events', async ({
	page,
}) => {
	const result = await page.evaluate(async () => {
		const element = document.createElement('table-sortable');
		element.innerHTML =
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Bob</td></tr><tr><td>Alice</td></tr></tbody></table>';
		const properties = {
			labelSortable: 'Trier',
			labelAscending: 'Croissant',
			labelDescending: 'Décroissant',
		};
		const attributes = [
			'label-sortable',
			'label-ascending',
			'label-descending',
		];
		Object.assign(element, properties);
		let events = 0;
		element.addEventListener('table-sortable:sort', () => events++);
		const markup = element.innerHTML;
		const { TableSortableElement } =
			await import('../../table-sortable.js');
		const classOnly = !customElements.get('table-sortable');
		customElements.define('table-sortable', TableSortableElement);
		customElements.upgrade(element);
		const upgraded = Object.keys(properties).map((property, i) => ({
			property,
			own: Object.hasOwn(element, property),
			value: element[property],
			attribute: element.getAttribute(attributes[i]),
		}));
		element.labelSortable = 'Tap to sort';
		element.labelAscending = null;
		element.labelDescending = '';
		await new Promise(requestAnimationFrame);
		const detached = {
			values: attributes.map((attribute) =>
				element.getAttribute(attribute),
			),
			unchanged: element.innerHTML === markup,
			styles: !!document.getElementById('table-sortable-styles'),
			events,
		};
		document.body.append(element);
		await new Promise(requestAnimationFrame);
		return {
			classOnly,
			upgraded,
			detached,
			descriptions: [
				...element.querySelectorAll('.table-sortable-description'),
			].map((node) => node.textContent),
			events,
		};
	});
	expect(result.classOnly).toBe(true);
	expect(result.upgraded).toEqual([
		{
			property: 'labelSortable',
			own: false,
			value: 'Trier',
			attribute: 'Trier',
		},
		{
			property: 'labelAscending',
			own: false,
			value: 'Croissant',
			attribute: 'Croissant',
		},
		{
			property: 'labelDescending',
			own: false,
			value: 'Décroissant',
			attribute: 'Décroissant',
		},
	]);
	expect(result.detached).toEqual({
		values: ['Tap to sort', null, null],
		unchanged: true,
		styles: false,
		events: 0,
	});
	expect(result.descriptions).toEqual([
		'Tap to sort',
		'sorted ascending. Click to sort descending',
		'sorted descending. Click to sort ascending',
	]);
	expect(result.events).toBe(0);
});

test('keyboard sorting, live translation, and reconnection preserve controls and event contracts', async ({
	page,
}) => {
	await page.evaluate(async () => {
		document.body.innerHTML =
			'<table-sortable><table><caption>People</caption><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Bob</td></tr><tr><td>Alice</td></tr></tbody></table></table-sortable>';
		await import('../../define.js');
		window.sortEvents = [];
		document
			.querySelector('table-sortable')
			.addEventListener('table-sortable:sort', (event) => {
				window.sortEvents.push({
					column: event.detail.column,
					direction: event.detail.direction,
					header:
						event.detail.header === document.querySelector('th'),
					bubbles: event.bubbles,
					composed: event.composed,
					cancelable: event.cancelable,
					sort: document
						.querySelector('th')
						.getAttribute('aria-sort'),
					first: document.querySelector('tbody td').textContent,
				});
			});
	});
	const button = page.getByRole('button', { name: 'Name', exact: true });
	await expect(button).toHaveAccessibleDescription('Click to sort ascending');
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(button).toBeFocused();
	await expect(button).toHaveAccessibleDescription(
		'sorted ascending. Click to sort descending',
	);
	await page.evaluate(() => {
		const element = document.querySelector('table-sortable');
		window.originalButton = element.querySelector('button');
		element.labelAscending = 'Croissant';
		element.setAttribute('label-descending', 'Décroissant');
	});
	await expect(button).toBeFocused();
	await expect(button).toHaveAccessibleDescription('Croissant');
	await page.keyboard.press('Space');
	await expect(button).toHaveAccessibleDescription('Décroissant');
	await page.evaluate(async () => {
		const element = document.querySelector('table-sortable');
		element.remove();
		element.labelDescending = 'Descending again';
		window.originalButton.click();
		document.body.append(element);
		await new Promise(requestAnimationFrame);
	});
	await expect(button).toHaveAccessibleDescription('Descending again');
	expect(
		await button.evaluate((node) => node === window.originalButton),
	).toBe(true);
	await expect(page.locator('caption')).toHaveText('People');
	await expect(page.locator('th')).toHaveAttribute('aria-sort', 'descending');
	expect(await page.evaluate(() => window.sortEvents)).toEqual([
		{
			column: 0,
			direction: 'asc',
			header: true,
			bubbles: true,
			composed: false,
			cancelable: false,
			sort: 'ascending',
			first: 'Alice',
		},
		{
			column: 0,
			direction: 'desc',
			header: true,
			bubbles: true,
			composed: false,
			cancelable: false,
			sort: 'descending',
			first: 'Bob',
		},
	]);
});
