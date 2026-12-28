import { execFileSync } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

it('generates the nine authored examples and preserves native tables and source excerpts', async () => {
	const catalog = JSON.parse(await readFile('examples/catalog.json', 'utf8'));
	expect(catalog.examples.map(({ id }) => id)).toEqual([
		'employee-directory',
		'product-pricing',
		'sort-by-last-name',
		'department-groups',
		'french-table',
		'sort-event-listener',
		'svg-caret-table',
		'esm-class-import',
		'unpkg-auto-register',
	]);
	for (const example of catalog.examples) {
		const page = example.id.startsWith('esm-')
			? 'esm'
			: example.id.startsWith('unpkg-')
				? 'unpkg'
				: 'index';
		const template = document.createElement('template');
		template.innerHTML = await readFile(`demo/${page}.html`, 'utf8');
		const live = template.content.querySelector(`#${example.id} .demo`);
		const authored = document.createElement('template');
		authored.innerHTML = example.html;
		const normalized = (node) =>
			node.outerHTML
				.replace(/\s+/g, ' ')
				.replace(/>\s+/g, '>')
				.replace(/\s+</g, '<');
		expect(normalized(live.querySelector('table-sortable'))).toBe(
			normalized(authored.content.querySelector('table-sortable')),
		);
		for (const source of example.sources)
			expect(
				template.content.querySelector(`#${example.id} pre code`)
					.textContent,
			).toContain(source.code);
		if (example.lang === 'fr') expect(live.getAttribute('lang')).toBe('fr');
	}
	execFileSync(process.execPath, ['scripts/build-examples.js', '--check']);
});

it('stages behavior modules while keeping the npm catalog and authoring files outside Pages', async () => {
	execFileSync(process.execPath, ['scripts/build-pages.js']);
	for (const id of ['department-groups', 'sort-event-listener']) {
		expect(await readFile(`_site/examples/${id}/behavior.js`, 'utf8')).toBe(
			await readFile(`examples/${id}/behavior.js`, 'utf8'),
		);
		expect(
			execFileSync(
				process.execPath,
				[
					'--input-type=module',
					'-e',
					`import { mount } from '@aarongustafson/table-sortable/examples/${id}/behavior.js'; console.log(typeof mount);`,
				],
				{ encoding: 'utf8' },
			).trim(),
		).toBe('function');
	}
	for (const file of [
		'node_modules',
		'test',
		'package.json',
		'examples/catalog.json',
		'examples/index.json',
	])
		await expect(access(`_site/${file}`)).rejects.toMatchObject({
			code: 'ENOENT',
		});
});
