import { test, expect } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

test('catalog behavior mounts stay isolated and remove listeners on cleanup', async ({
	page,
}) => {
	await serveDemo(page);
	await page.goto('http://code-demo.test/demo/index.html');
	const result = await page.evaluate(async () => {
		const catalog = await fetch('/examples/catalog.json').then((response) =>
			response.json(),
		);
		const load = async (id) => {
			const url = new URL(`/examples/${id}/behavior.js`, location.href);
			return (await import(url.href)).mount;
		};
		const groupMount = await load('department-groups');
		const eventMount = await load('sort-event-listener');
		const groups = document.createElement('div');
		const events = document.createElement('div');
		groups.innerHTML = catalog.examples.find(
			({ id }) => id === 'department-groups',
		).html;
		events.innerHTML = catalog.examples.find(
			({ id }) => id === 'sort-event-listener',
		).html;
		const groupCleanup = groupMount(groups);
		const eventCleanup = eventMount(events);
		const rows = [...groups.querySelectorAll('tbody tr')];
		rows[0].parentElement.append(rows[0]);
		groups
			.querySelector('table-sortable')
			.dispatchEvent(new CustomEvent('table-sortable:sort'));
		const stripes = [...groups.querySelectorAll('tbody tr')].map(
			(row) => row.dataset.demoStripe,
		);
		groupCleanup();
		rows[0].dataset.demoStripe = 'keep';
		groups
			.querySelector('table-sortable')
			.dispatchEvent(new CustomEvent('table-sortable:sort'));
		const afterGroupCleanup = rows[0].dataset.demoStripe;
		const emit = () =>
			events.querySelector('table-sortable').dispatchEvent(
				new CustomEvent('table-sortable:sort', {
					detail: {
						column: 0,
						direction: 'asc',
						header: {
							querySelector: () => ({
								textContent: '<img src=x onerror=alert(1)>',
							}),
						},
					},
				}),
			);
		emit();
		const first = events.querySelector('#event-messages > div').textContent;
		const images = events.querySelectorAll('img').length;
		eventCleanup();
		emit();
		const afterEventCleanup = events.querySelectorAll(
			'#event-messages > div',
		).length;
		const cleanup = eventMount(events);
		for (let i = 0; i < 7; i++) emit();
		cleanup();
		return {
			stripes,
			afterGroupCleanup,
			first,
			images,
			afterEventCleanup,
			count: events.querySelectorAll('#event-messages > div').length,
		};
	});
	expect(result.stripes).toEqual([
		'odd',
		'even',
		'odd',
		'even',
		'odd',
		'even',
		'odd',
		'even',
	]);
	expect(result.afterGroupCleanup).toBe('keep');
	expect(result.first).toContain('<img src=x onerror=alert(1)>');
	expect(result.images).toBe(0);
	expect(result.afterEventCleanup).toBe(1);
	expect(result.count).toBe(5);
});
