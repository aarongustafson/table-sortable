import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { lexer } from 'marked';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

it('trims block-edge margins inside demo sections', async () => {
	const styles = await read('../demo/demo-shell.css');
	expect(styles).toMatch(
		/\.demo-section(?:,\s*\.api-reference)?\s*\{[^}]*\bmargin-trim:\s*block;/,
	);
});

it('describes the real host properties, indicator hooks and registration exports', async () => {
	const manifest = JSON.parse(await read('../custom-elements.json'));
	const component = manifest.modules.find(
		(entry) => entry.path === 'table-sortable.js',
	).declarations[0];
	expect(component.attributes.map((entry) => entry.name)).toEqual([
		'label-sortable',
		'label-ascending',
		'label-descending',
	]);
	const types = await read('../table-sortable.d.ts');
	for (const property of [
		'labelSortable',
		'labelAscending',
		'labelDescending',
	]) {
		expect(
			component.members.find((entry) => entry.name === property).type
				.text,
		).toBe('string | null');
		expect(types).toContain(`get ${property}(): string | null`);
		expect(types).toContain(
			`set ${property}(value: string | null | undefined)`,
		);
	}
	expect(component.cssProperties.map((entry) => entry.name)).toEqual([
		'--table-sortable-indicator-asc',
		'--table-sortable-indicator-desc',
		'--sort-indicator-asc',
		'--sort-indicator-desc',
	]);
	expect(component.events[0].name).toBe('table-sortable:sort');
	expect(component.superclass.name).toBe('HTMLElement');
	expect(component.slots || []).toEqual([]);
	const helper = manifest.modules.find((entry) => entry.path === 'define.js');
	expect(helper.exports.map((entry) => entry.name)).toContain(
		'defineTableSortable',
	);
	expect(await read('../define.d.ts')).toContain('defineTableSortable');
});

it('does not replace package documentation with a README filename override', async () => {
	const manifest = JSON.parse(await read('../custom-elements.json'));
	expect(manifest).not.toHaveProperty('readme');
});

it('keeps package funding in sync with the root lock metadata', async () => {
	const pkg = JSON.parse(await read('../package.json'));
	const lock = JSON.parse(await read('../package-lock.json'));
	expect(pkg.funding).toEqual({
		type: 'github',
		url: 'https://github.com/sponsors/aarongustafson',
	});
	expect(lock.packages[''].funding).toEqual(pkg.funding);
});

it('renders a complete three-column CSS property reference', async () => {
	const tables = lexer(await read('../README.md')).filter(
		(token) => token.type === 'table',
	);
	const table = tables.find((token) => token.header[0].text === 'Property');
	expect(table).toBeDefined();
	expect(table.header).toHaveLength(3);
	expect(
		table.rows
			.flat()
			.map((cell) => cell.text)
			.join(' '),
	).toContain('--table-sortable-indicator-asc');
	for (const row of table.rows) expect(row).toHaveLength(3);
});

it('keeps the French snippet language separate from syntax and English controls', async () => {
	const template = document.createElement('template');
	template.innerHTML = await read('../demo/index.html');
	const example = template.content.querySelector('#french-table');
	const pre = example.querySelector('pre');
	expect(pre.getAttribute('lang')).toBe('fr');
	expect(pre.getAttribute('data-language')).toBe('html');
	expect(pre.closest('micro-lighter').hasAttribute('lang')).toBe(false);
	expect(pre.textContent).not.toMatch(/\blang=/);
	expect(example.querySelector('.demo').getAttribute('lang')).toBe('fr');
	expect(example.querySelector('table-sortable').hasAttribute('lang')).toBe(
		false,
	);
});
