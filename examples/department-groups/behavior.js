export function mount(root) {
	const table = root
		.querySelector('.grouped-table')
		.closest('table-sortable');
	const applyStripes = () => {
		table.querySelectorAll('tbody tr').forEach((row, index) => {
			row.dataset.demoStripe = index % 2 === 0 ? 'odd' : 'even';
		});
	};
	applyStripes();
	table.addEventListener('table-sortable:sort', applyStripes);
	return () => table.removeEventListener('table-sortable:sort', applyStripes);
}
