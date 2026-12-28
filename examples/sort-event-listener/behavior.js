export function mount(root) {
	const table = root.querySelector('#event-demo');
	const messages = root.querySelector('#event-messages');
	let count = 0;
	const record = (event) => {
		count++;
		const { column, direction, header } = event.detail;
		const name = header.querySelector('button').textContent.trim();
		const message = document.createElement('div');
		message.textContent = `[${count}] Sorted by "${name}" (column ${column}) in ${direction}ending order`;
		if (messages.querySelector('em')) messages.replaceChildren();
		messages.prepend(message);
		while (messages.children.length > 5) messages.lastChild.remove();
	};
	table.addEventListener('table-sortable:sort', record);
	return () => table.removeEventListener('table-sortable:sort', record);
}
