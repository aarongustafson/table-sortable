export type TableSortableDirection = 'asc' | 'desc';

export interface TableSortableSortDetail {
	/** Zero-based column index. */
	column: number;
	direction: TableSortableDirection;
	/** Active authored header, not a clone. */
	header: HTMLElement;
}

/** Once after each button activation commits rows/ARIA. Bubbles; not composed or cancelable. */
export type TableSortableSortEvent = CustomEvent<TableSortableSortDetail>;

export declare class TableSortableElement extends HTMLElement {
	/**
	 * Authored label-sortable, or null when absent; missing/empty uses the default.
	 * Setting null, undefined, or '' removes the attribute. Updates connected
	 * descriptions in place; detached changes apply when reconnected.
	 * Pre-definition values replay immediately on upgrade, including detached hosts.
	 */
	get labelSortable(): string | null;
	set labelSortable(value: string | null | undefined);
	/** Authored label-ascending; same reflection and live-update rules as labelSortable. */
	get labelAscending(): string | null;
	set labelAscending(value: string | null | undefined);
	/** Authored label-descending; same reflection and live-update rules as labelSortable. */
	get labelDescending(): string | null;
	set labelDescending(value: string | null | undefined);
}

declare global {
	interface HTMLElementTagNameMap {
		'table-sortable': TableSortableElement;
	}

	interface GlobalEventHandlersEventMap {
		'table-sortable:sort': TableSortableSortEvent;
	}
}

export {};
