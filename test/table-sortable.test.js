import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TableSortableElement } from '../table-sortable.js';

const waitForComponent = () =>
	new Promise((resolve) => {
		if (typeof requestAnimationFrame === 'function') {
			requestAnimationFrame(() => {
				requestAnimationFrame(resolve);
			});
			return;
		}
		setTimeout(resolve, 0);
	});

describe('TableSortableElement', () => {
	let element;

	beforeEach(() => {
		// Define custom element if not already defined
		if (!customElements.get('table-sortable')) {
			customElements.define('table-sortable', TableSortableElement);
		}

		element = document.createElement('table-sortable');
		document.body.appendChild(element);
	});

	afterEach(() => {
		if (element && element.parentNode) {
			element.parentNode.removeChild(element);
		}
	});

	it('should be defined', () => {
		expect(customElements.get('table-sortable')).toBe(TableSortableElement);
	});

	it('should create an instance', () => {
		expect(element).toBeInstanceOf(TableSortableElement);
		expect(element).toBeInstanceOf(HTMLElement);
	});

	it('should not have a shadow root (uses light DOM)', () => {
		expect(element.shadowRoot).toBeNull();
	});

	describe('Property reflection', () => {
		it('reflects property assignments to attributes', () => {
			element.labelSortable = 'Tap to sort';
			expect(element.getAttribute('label-sortable')).toBe('Tap to sort');
		});

		it('exposes attribute values through properties', () => {
			element.setAttribute('label-ascending', 'Ascending label');
			expect(element.labelAscending).toBe('Ascending label');
		});

		it('preserves pre-connection property assignments', async () => {
			const preConnected = document.createElement('table-sortable');
			preConnected.labelDescending = 'Descending label';
			preConnected.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Alice</td></tr>
					</tbody>
				</table>
			`;
			document.body.appendChild(preConnected);
			await waitForComponent();
			expect(preConnected.getAttribute('label-descending')).toBe(
				'Descending label',
			);
			preConnected.remove();
		});
	});

	describe('Progressive enhancement', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Age</th>
							<th>City</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Charlie</td>
							<td>35</td>
							<td>New York</td>
						</tr>
						<tr>
							<td>Alice</td>
							<td>28</td>
							<td>Boston</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should inject buttons into plain th elements', () => {
			const headers = element.querySelectorAll('thead th');
			headers.forEach((th) => {
				const button = th.querySelector('button');
				expect(button).toBeTruthy();
				expect(button.type).toBe('button');
			});
		});

		it('should preserve th text content in injected buttons', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const button = nameHeader.querySelector('button');
			expect(button.textContent).toBe('Name');
		});

		it('should make auto-injected buttons sortable', () => {
			const nameButton = element.querySelector(
				'thead th:first-child button',
			);
			nameButton.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Alice');
			expect(rows[1].querySelector('td').textContent).toBe('Charlie');
		});

		it('should add accessibility attributes to auto-injected buttons', () => {
			const th = element.querySelector('thead th');
			const button = th.querySelector('button');
			// Buttons don't need role="button" or tabindex (they have these by default)
			expect(button.getAttribute('role')).toBeNull();
			expect(button.getAttribute('tabindex')).toBeNull();
			expect(th.getAttribute('aria-sort')).toBe('none');
		});
	});

	describe('Basic table setup', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Age</th>
							<th>City</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Charlie</td>
							<td>35</td>
							<td>New York</td>
						</tr>
						<tr>
							<td>Alice</td>
							<td>28</td>
							<td>Boston</td>
						</tr>
						<tr>
							<td>Bob</td>
							<td>42</td>
							<td>Chicago</td>
						</tr>
					</tbody>
				</table>
			`;
			// Wait for requestAnimationFrame-driven initialization
			await waitForComponent();
		});

		it('should find and set up the table', () => {
			expect(element._table).toBeTruthy();
			expect(element._table.tagName).toBe('TABLE');
		});

		it('should add aria-sort="none" to sortable headers', () => {
			const headers = element.querySelectorAll('thead th');
			headers.forEach((th) => {
				expect(th.getAttribute('aria-sort')).toBe('none');
			});
		});

		it('should create shared descriptions for each sort state', () => {
			const buttons = element.querySelectorAll('thead th button');
			const descriptionIds = new Set();

			buttons.forEach((button) => {
				const descriptionId = button.getAttribute('aria-describedby');
				const description = element.querySelector(`#${descriptionId}`);

				expect(descriptionId).toBeTruthy();
				expect(description.textContent).toBe('Click to sort ascending');
				expect(description.classList).toContain(
					'table-sortable-description',
				);
				descriptionIds.add(descriptionId);
			});

			expect(descriptionIds.size).toBe(1);
			expect(
				element.querySelectorAll('.table-sortable-description'),
			).toHaveLength(3);
			expect(
				Array.from(
					element.querySelectorAll('.table-sortable-description'),
				).map((description) => description.textContent),
			).toEqual([
				'Click to sort ascending',
				'sorted ascending. Click to sort descending',
				'sorted descending. Click to sort ascending',
			]);
		});

		it('should not create a live region', () => {
			const liveRegion = element.querySelector('[role="status"]');
			expect(liveRegion).toBeNull();
		});
	});

	describe('Sorting functionality', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Age</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Charlie</td>
							<td>35</td>
						</tr>
						<tr>
							<td>Alice</td>
							<td>28</td>
						</tr>
						<tr>
							<td>Bob</td>
							<td>42</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should sort alphabetically in ascending order on first click', () => {
			const nameHeader = element.querySelector(
				'thead th:first-child button',
			);
			nameHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Alice');
			expect(rows[1].querySelector('td').textContent).toBe('Bob');
			expect(rows[2].querySelector('td').textContent).toBe('Charlie');
		});

		it('should sort alphabetically in descending order on second click', () => {
			const nameHeader = element.querySelector(
				'thead th:first-child button',
			);
			nameHeader.click(); // First click: ascending
			nameHeader.click(); // Second click: descending

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Charlie');
			expect(rows[1].querySelector('td').textContent).toBe('Bob');
			expect(rows[2].querySelector('td').textContent).toBe('Alice');
		});

		it('should sort numerically', () => {
			const ageHeader = element.querySelector(
				'thead th:nth-child(2) button',
			);
			ageHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].children[1].textContent).toBe('28');
			expect(rows[1].children[1].textContent).toBe('35');
			expect(rows[2].children[1].textContent).toBe('42');
		});

		it('should reference the description for each column sort state', () => {
			const nameButton = element.querySelector(
				'thead th:first-child button',
			);
			const ageButton = element.querySelector(
				'thead th:nth-child(2) button',
			);
			const nameDescription = nameButton.getAttribute('aria-describedby');
			const ageDescription = ageButton.getAttribute('aria-describedby');
			const descriptions = Array.from(
				element.querySelectorAll('.table-sortable-description'),
			);

			expect(nameDescription).toBeTruthy();
			expect(ageDescription).toBe(nameDescription);

			nameButton.click();

			const ascendingDescription =
				nameButton.getAttribute('aria-describedby');
			expect(ascendingDescription).not.toBe(nameDescription);
			expect(
				element.querySelector(`#${ascendingDescription}`).textContent,
			).toBe('sorted ascending. Click to sort descending');
			expect(ageButton.getAttribute('aria-describedby')).toBe(
				ageDescription,
			);

			nameButton.click();

			const descendingDescription =
				nameButton.getAttribute('aria-describedby');
			expect(descendingDescription).not.toBe(ascendingDescription);
			expect(
				element.querySelector(`#${descendingDescription}`).textContent,
			).toBe('sorted descending. Click to sort ascending');

			ageButton.click();

			expect(nameButton.getAttribute('aria-describedby')).toBe(
				nameDescription,
			);
			expect(ageButton.getAttribute('aria-describedby')).toBe(
				ascendingDescription,
			);
			expect(
				Array.from(
					element.querySelectorAll('.table-sortable-description'),
				),
			).toEqual(descriptions);
		});

		it('should add "active" class to sorted column header', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const nameLink = nameHeader.querySelector('button');
			nameLink.click();

			expect(nameHeader.classList.contains('active')).toBe(true);
		});

		it('should add "up" class for ascending sort', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const nameLink = nameHeader.querySelector('button');
			nameLink.click();

			expect(nameHeader.classList.contains('up')).toBe(true);
			expect(nameHeader.classList.contains('down')).toBe(false);
		});

		it('should add "down" class for descending sort', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const nameLink = nameHeader.querySelector('button');
			nameLink.click(); // First click: ascending
			nameLink.click(); // Second click: descending

			expect(nameHeader.classList.contains('down')).toBe(true);
			expect(nameHeader.classList.contains('up')).toBe(false);
		});

		it('should remove active class from previously sorted column', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const ageHeader = element.querySelector('thead th:nth-child(2)');
			const nameLink = nameHeader.querySelector('button');
			const ageLink = ageHeader.querySelector('button');

			nameLink.click();
			expect(nameHeader.classList.contains('active')).toBe(true);

			ageLink.click();
			expect(nameHeader.classList.contains('active')).toBe(false);
			expect(ageHeader.classList.contains('active')).toBe(true);
		});

		it('should update aria-sort when sorting', () => {
			const nameHeader = element.querySelector('thead th:first-child');
			const nameLink = nameHeader.querySelector('button');

			// Initial state
			expect(nameHeader.getAttribute('aria-sort')).toBe('none');

			// After first click (ascending)
			nameLink.click();
			expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');

			// After second click (descending)
			nameLink.click();
			expect(nameHeader.getAttribute('aria-sort')).toBe('descending');
		});

		it('should fire table-sortable:sort event', () => {
			const handler = vi.fn();
			element.addEventListener('table-sortable:sort', handler);

			const nameLink = element.querySelector(
				'thead th:first-child button',
			);
			nameLink.click();

			expect(handler).toHaveBeenCalledTimes(1);
			expect(handler.mock.calls[0][0].detail).toMatchObject({
				column: 0,
				direction: 'asc',
			});
		});

		it('should fire event with descending direction on second click', () => {
			const handler = vi.fn();
			element.addEventListener('table-sortable:sort', handler);

			const nameLink = element.querySelector(
				'thead th:first-child button',
			);
			nameLink.click();
			nameLink.click();

			expect(handler).toHaveBeenCalledTimes(2);
			expect(handler.mock.calls[1][0].detail.direction).toBe('desc');
		});
	});

	describe('Keyboard accessibility', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Charlie</td></tr>
						<tr><td>Alice</td></tr>
						<tr><td>Bob</td></tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should sort when Enter key is pressed', () => {
			const nameLink = element.querySelector('thead th button');
			const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });

			nameLink.dispatchEvent(enterEvent);

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Alice');
		});

		it('should sort when Space key is pressed', () => {
			const nameLink = element.querySelector('thead th button');
			const spaceEvent = new KeyboardEvent('keydown', { key: ' ' });

			nameLink.dispatchEvent(spaceEvent);

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Alice');
		});

		it('should not sort on other keys', () => {
			const nameLink = element.querySelector('thead th button');
			const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });

			nameLink.dispatchEvent(tabEvent);

			const rows = element.querySelectorAll('tbody tr');
			// Should remain unsorted
			expect(rows[0].querySelector('td').textContent).toBe('Charlie');
		});
	});

	describe('Custom sort keys', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Product</th>
							<th>Price</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td data-sort-value="WIDGET-B">Widget B</td>
							<td data-sort-value="50">$50.00</td>
						</tr>
						<tr>
							<td data-sort-value="WIDGET-A">Widget A</td>
							<td data-sort-value="30">$30.00</td>
						</tr>
						<tr>
							<td data-sort-value="WIDGET-C">Widget C</td>
							<td data-sort-value="100">$100.00</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should use data-sort-value attribute for sorting', () => {
			const productHeader = element.querySelector(
				'thead th:first-child button',
			);
			productHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Widget A');
			expect(rows[1].querySelector('td').textContent).toBe('Widget B');
			expect(rows[2].querySelector('td').textContent).toBe('Widget C');
		});

		it('should sort numeric data-sort-value values numerically', () => {
			const priceHeader = element.querySelector(
				'thead th:nth-child(2) button',
			);
			priceHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].children[1].textContent).toBe('$30.00');
			expect(rows[1].children[1].textContent).toBe('$50.00');
			expect(rows[2].children[1].textContent).toBe('$100.00');
		});

		it('should sort floating-point values numerically', () => {
			element.querySelector('tbody').innerHTML = `
				<tr><td>Widget A</td><td>30.5</td></tr>
				<tr><td>Widget B</td><td>200.17</td></tr>
				<tr><td>Widget C</td><td>5.9</td></tr>
			`;

			const priceHeader = element.querySelector(
				'thead th:nth-child(2) button',
			);
			priceHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].children[1].textContent).toBe('5.9');
			expect(rows[1].children[1].textContent).toBe('30.5');
			expect(rows[2].children[1].textContent).toBe('200.17');
		});
	});

	describe('[data-sort-as] element support', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td><span data-sort-as>LAST</span>First Last</td>
						</tr>
						<tr>
							<td><span data-sort-as>FIRST</span>Alpha Beta</td>
						</tr>
						<tr>
							<td><span data-sort-as>MIDDLE</span>Mid Point</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should use [data-sort-as] element for sorting', () => {
			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			const rows = element.querySelectorAll('tbody tr');
			// The sort keys are: FIRST, LAST, MIDDLE
			// Alphabetically ascending: FIRST < LAST < MIDDLE
			// So sorted order should be: FIRST (Alpha Beta), LAST (First Last), MIDDLE (Mid Point)
			expect(rows[0].querySelector('td').textContent).toContain(
				'Alpha Beta',
			);
			expect(rows[1].querySelector('td').textContent).toContain(
				'First Last',
			);
			expect(rows[2].querySelector('td').textContent).toContain(
				'Mid Point',
			);
		});
	});

	describe('Grouped tbody support', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Score</th>
						</tr>
					</thead>
					<tbody>
						<tr data-table-sort-group="group1">
							<td>Charlie</td>
							<td>85</td>
						</tr>
					</tbody>
					<tbody>
						<tr data-table-sort-group="group2">
							<td>Alice</td>
							<td>92</td>
						</tr>
					</tbody>
					<tbody>
						<tr data-table-sort-group="group3">
							<td>Bob</td>
							<td>78</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should maintain grouped tbody elements when sorting', () => {
			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			const tbodies = element.querySelectorAll('tbody');
			expect(tbodies.length).toBe(3);
		});

		it('should sort groups correctly', () => {
			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			const tbodies = element.querySelectorAll('tbody');
			expect(tbodies[0].querySelector('td').textContent).toBe('Alice');
			expect(tbodies[1].querySelector('td').textContent).toBe('Bob');
			expect(tbodies[2].querySelector('td').textContent).toBe('Charlie');
		});

		it('should create single tbody when no groups present', async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Charlie</td></tr>
						<tr><td>Alice</td></tr>
					</tbody>
				</table>
			`;
			// Manually trigger setup since innerHTML change doesn't fire connectedCallback
			element._setupTable();
			element._ensureColgroup();
			element._setupAccessibility();
			element._addEventListeners();

			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			const tbodies = element.querySelectorAll('tbody');
			expect(tbodies.length).toBe(1);
		});

		it('should keep multiple rows together within their tbody group', async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Score</th>
						</tr>
					</thead>
					<tbody>
						<tr data-table-sort-group="engineering">
							<td>Charlie</td>
							<td>85</td>
						</tr>
						<tr data-table-sort-group="engineering">
							<td>Frank</td>
							<td>88</td>
						</tr>
						<tr data-table-sort-group="engineering">
							<td>Eve</td>
							<td>76</td>
						</tr>
					</tbody>
					<tbody>
						<tr data-table-sort-group="design">
							<td>Alice</td>
							<td>92</td>
						</tr>
						<tr data-table-sort-group="design">
							<td>Grace</td>
							<td>98</td>
						</tr>
					</tbody>
					<tbody>
						<tr data-table-sort-group="sales">
							<td>Bob</td>
							<td>78</td>
						</tr>
						<tr data-table-sort-group="sales">
							<td>Henry</td>
							<td>84</td>
						</tr>
					</tbody>
				</table>
			`;
			// Manually trigger setup since innerHTML change doesn't fire connectedCallback
			element._setupTable();
			element._ensureColgroup();
			element._setupAccessibility();
			element._addEventListeners();

			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			const tbodies = element.querySelectorAll('tbody');
			// Should still have 3 tbody elements
			expect(tbodies.length).toBe(3);

			// Design group (2 rows) - Alice is first alphabetically
			expect(tbodies[0].querySelectorAll('tr').length).toBe(2);
			expect(
				tbodies[0].querySelectorAll('tr')[0].querySelector('td')
					.textContent,
			).toBe('Alice');
			expect(
				tbodies[0].querySelectorAll('tr')[1].querySelector('td')
					.textContent,
			).toBe('Grace');

			// Sales group (2 rows) - Bob comes next alphabetically
			expect(tbodies[1].querySelectorAll('tr').length).toBe(2);
			expect(
				tbodies[1].querySelectorAll('tr')[0].querySelector('td')
					.textContent,
			).toBe('Bob');
			expect(
				tbodies[1].querySelectorAll('tr')[1].querySelector('td')
					.textContent,
			).toBe('Henry');

			// Engineering group (3 rows) - Charlie comes after Alice and Bob
			expect(tbodies[2].querySelectorAll('tr').length).toBe(3);
			expect(
				tbodies[2].querySelectorAll('tr')[0].querySelector('td')
					.textContent,
			).toBe('Charlie');
			expect(
				tbodies[2].querySelectorAll('tr')[1].querySelector('td')
					.textContent,
			).toBe('Eve');
			expect(
				tbodies[2].querySelectorAll('tr')[2].querySelector('td')
					.textContent,
			).toBe('Frank');
		});

		it('should inherit groups from tbody with row-level overrides', async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr><th>Name</th></tr>
					</thead>
					<tbody data-table-sort-group="engineering">
						<tr><td>Charlie</td></tr>
						<tr data-table-sort-group="design"><td>Alice</td></tr>
						<tr><td>Frank</td></tr>
					</tbody>
					<tbody data-table-sort-group="sales">
						<tr><td>Bob</td></tr>
					</tbody>
				</table>
			`;
			element._setupTable();
			element._ensureColgroup();
			element._setupAccessibility();
			element._addEventListeners();

			const nameHeader = element.querySelector('thead th button');
			nameHeader.click();

			let tbodies = element.querySelectorAll('tbody');
			expect(tbodies.length).toBe(3);
			expect(tbodies[0].getAttribute('data-table-sort-group')).toBe(
				'design',
			);
			expect(tbodies[1].getAttribute('data-table-sort-group')).toBe(
				'sales',
			);
			expect(tbodies[2].getAttribute('data-table-sort-group')).toBe(
				'engineering',
			);
			expect(tbodies[2].querySelectorAll('tr').length).toBe(2);

			nameHeader.click();

			tbodies = element.querySelectorAll('tbody');
			expect(tbodies.length).toBe(3);
			expect(tbodies[0].getAttribute('data-table-sort-group')).toBe(
				'engineering',
			);
			expect(tbodies[0].querySelectorAll('tr').length).toBe(2);
		});
	});

	describe('Button elements as sort triggers', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th><button type="button">Name</button></th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Charlie</td></tr>
						<tr><td>Alice</td></tr>
						<tr><td>Bob</td></tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should work with button elements', () => {
			const button = element.querySelector('thead th button');
			// Buttons don't need role="button" or tabindex (native behavior)
			expect(button.getAttribute('role')).toBeNull();
			expect(button.getAttribute('tabindex')).toBeNull();
		});

		it('should sort when button is clicked', () => {
			const button = element.querySelector('thead th button');
			button.click();

			const rows = element.querySelectorAll('tbody tr');
			expect(rows[0].querySelector('td').textContent).toBe('Alice');
			expect(rows[1].querySelector('td').textContent).toBe('Bob');
			expect(rows[2].querySelector('td').textContent).toBe('Charlie');
		});
	});

	describe('Screen reader sort semantics', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Alice</td></tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should rely on aria-sort and descriptions without programmatic announcements', () => {
			element.ariaNotify = vi.fn();

			const nameLink = element.querySelector('thead th button');
			nameLink.click();

			expect(element.ariaNotify).not.toHaveBeenCalled();
			expect(element._liveRegion).toBeFalsy();
			expect(nameLink.closest('th').getAttribute('aria-sort')).toBe(
				'ascending',
			);
			const description = element.querySelector(
				`#${nameLink.getAttribute('aria-describedby')}`,
			);
			expect(description.textContent).toContain('sorted ascending');
		});
	});

	describe('Colgroup and col injection', () => {
		beforeEach(async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
							<th>Age</th>
							<th>City</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Alice</td>
							<td>28</td>
							<td>Boston</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should inject colgroup if not present', () => {
			const colgroup = element.querySelector('colgroup');
			expect(colgroup).toBeTruthy();
		});

		it('should inject col elements matching column count', () => {
			const cols = element.querySelectorAll('colgroup col');
			expect(cols.length).toBe(3);
		});

		it('should add sorted class to col when sorting', () => {
			const nameLink = element.querySelector(
				'thead th:first-child button',
			);
			nameLink.click();

			const firstCol = element.querySelector('colgroup col:first-child');
			expect(firstCol.classList.contains('sorted')).toBe(true);
		});

		it('should move sorted class when sorting different column', () => {
			const nameLink = element.querySelector(
				'thead th:first-child button',
			);
			const ageLink = element.querySelector(
				'thead th:nth-child(2) button',
			);

			nameLink.click();
			let firstCol = element.querySelector('colgroup col:first-child');
			expect(firstCol.classList.contains('sorted')).toBe(true);

			ageLink.click();
			firstCol = element.querySelector('colgroup col:first-child');
			const secondCol = element.querySelector(
				'colgroup col:nth-child(2)',
			);
			expect(firstCol.classList.contains('sorted')).toBe(false);
			expect(secondCol.classList.contains('sorted')).toBe(true);
		});

		it('should not create colgroup if one already exists', async () => {
			element.innerHTML = `
				<table>
					<colgroup>
						<col>
						<col>
					</colgroup>
					<thead>
						<tr>
							<th>Name</th>
							<th>Age</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td>Alice</td>
							<td>28</td>
						</tr>
					</tbody>
				</table>
			`;
			await waitForComponent();

			const colgroups = element.querySelectorAll('colgroup');
			expect(colgroups.length).toBe(1);
		});
	});

	describe('Custom label attributes', () => {
		beforeEach(async () => {
			element.setAttribute('label-sortable', 'Trier');
			element.setAttribute('label-ascending', 'trié croissant');
			element.setAttribute('label-descending', 'trié décroissant');

			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Alice</td></tr>
						<tr><td>Bob</td></tr>
					</tbody>
				</table>
			`;
			await waitForComponent();
		});

		it('should use custom labels for each described sort state', () => {
			const button = element.querySelector('thead th button');
			let description = element.querySelector(
				`#${button.getAttribute('aria-describedby')}`,
			);

			expect(description.textContent).toBe('Trier');

			button.click();
			description = element.querySelector(
				`#${button.getAttribute('aria-describedby')}`,
			);
			expect(description.textContent).toBe('trié croissant');

			button.click();
			description = element.querySelector(
				`#${button.getAttribute('aria-describedby')}`,
			);
			expect(description.textContent).toBe('trié décroissant');
		});

		it('updates descriptions in place without sorting, replacing controls, or losing focus', () => {
			const button = element.querySelector('thead th button');
			button.click();
			button.focus();
			const rows = [...element.querySelectorAll('tbody tr')];
			const descriptions = [
				...element.querySelectorAll('.table-sortable-description'),
			];
			const handler = vi.fn();
			element.addEventListener('table-sortable:sort', handler);

			element.labelSortable = '<img src=x onerror=alert(1)>';
			element.setAttribute('label-ascending', 'Croissant');
			element.labelDescending = 'Décroissant';

			expect(descriptions.map((node) => node.textContent)).toEqual([
				'<img src=x onerror=alert(1)>',
				'Croissant',
				'Décroissant',
			]);
			expect(element.querySelector('img')).toBeNull();
			expect(element.querySelector('thead th button')).toBe(button);
			expect(document.activeElement).toBe(button);
			expect(element.querySelector('th').getAttribute('aria-sort')).toBe(
				'ascending',
			);
			expect([...element.querySelectorAll('tbody tr')]).toEqual(rows);
			expect(handler).not.toHaveBeenCalled();
		});

		it('keeps authored getters and existing empty/null fallback semantics for live labels', () => {
			const descriptions = element.querySelectorAll(
				'.table-sortable-description',
			);
			element.setAttribute('label-sortable', '');
			element.labelAscending = null;
			element.labelDescending = '';

			expect(element.labelSortable).toBe('');
			expect(element.labelAscending).toBeNull();
			expect(element.labelDescending).toBeNull();
			expect([...descriptions].map((node) => node.textContent)).toEqual([
				'Click to sort ascending',
				'sorted ascending. Click to sort descending',
				'sorted descending. Click to sort ascending',
			]);
		});

		it('reconnects without rebuilding or resetting sorting and applies detached label changes', async () => {
			const button = element.querySelector('thead th button');
			button.click();
			const description = element.querySelector(
				`#${button.getAttribute('aria-describedby')}`,
			);
			const handler = vi.fn();
			element.addEventListener('table-sortable:sort', handler);

			for (let i = 0; i < 2; i++) {
				element.remove();
				element.labelAscending = `Ascending ${i}`;
				expect(description.textContent).not.toBe(`Ascending ${i}`);
				button.click();
				expect(handler).not.toHaveBeenCalled();
				document.body.appendChild(element);
				await waitForComponent();
				expect(element.querySelector('thead th button')).toBe(button);
				expect(button.textContent).toBe('Name');
				expect(
					element.querySelector('th').getAttribute('aria-sort'),
				).toBe('ascending');
				expect(description.textContent).toBe(`Ascending ${i}`);
				expect(
					element.querySelectorAll('.table-sortable-description'),
				).toHaveLength(3);
			}

			button.click();
			expect(handler).toHaveBeenCalledTimes(1);
			expect(handler.mock.calls[0][0].detail.direction).toBe('desc');
		});

		it.each(['replace thead', 'append header'])(
			'reconciles detached structure changes on the same table: %s',
			async (change) => {
				const table = element.querySelector('table');
				const originalButton = table.querySelector('th button');
				originalButton.click();
				originalButton.click();
				const rows = [...table.querySelectorAll('tbody tr')];
				const handler = vi.fn();
				element.addEventListener('table-sortable:sort', handler);
				element.remove();

				if (change === 'replace thead') {
					const thead = document.createElement('thead');
					thead.innerHTML = '<tr><th>Name</th></tr>';
					table.querySelector('thead').replaceWith(thead);
				} else {
					const header = document.createElement('th');
					header.textContent = 'City';
					table.querySelector('thead tr').append(header);
					for (const row of rows) {
						const cell = document.createElement('td');
						cell.textContent =
							row.firstElementChild.textContent === 'Alice'
								? 'Athens'
								: 'Zurich';
						row.append(cell);
					}
				}
				table.querySelector('colgroup').remove();

				document.body.append(element);
				await waitForComponent();

				expect(element.querySelector('table')).toBe(table);
				expect([...table.querySelectorAll('tbody tr')]).toEqual(rows);
				expect(handler).not.toHaveBeenCalled();
				const headers = [...table.querySelectorAll('thead th')];
				for (const header of headers) {
					expect(header.querySelectorAll('button')).toHaveLength(1);
					const button = header.querySelector('button');
					expect(
						element.querySelector(
							`#${button.getAttribute('aria-describedby')}`,
						),
					).not.toBeNull();
				}
				expect(
					table.querySelectorAll('.table-sortable-description'),
				).toHaveLength(3);
				expect(table.querySelectorAll('col')).toHaveLength(
					headers.length,
				);
				if (change === 'append header') {
					expect(headers[0].querySelector('button')).toBe(
						originalButton,
					);
					expect(headers[0].getAttribute('aria-sort')).toBe(
						'descending',
					);
					expect(originalButton.textContent).toBe('Name');
				}

				headers.at(-1).querySelector('button').click();
				expect(handler).toHaveBeenCalledTimes(1);
				expect(handler.mock.calls[0][0].detail.direction).toBe('asc');
				expect(table.querySelector('tbody td').textContent).toBe(
					'Alice',
				);
			},
		);
	});

	describe('Cleanup', () => {
		it('should remove event listeners on disconnect', async () => {
			element.innerHTML = `
				<table>
					<thead>
						<tr>
							<th>Name</th>
						</tr>
					</thead>
					<tbody>
						<tr><td>Alice</td></tr>
					</tbody>
				</table>
			`;
			await waitForComponent();

			const handler = vi.fn();
			element.addEventListener('table-sortable:sort', handler);

			element.remove();

			const nameLink = element.querySelector('thead th button');
			nameLink.click();

			expect(handler).not.toHaveBeenCalled();
			expect(element.parentNode).toBeNull();
		});
	});
});
