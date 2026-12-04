/** Physical docking regions supported by the bounded workspace. */
export const dockEdges = Object.freeze(['left', 'right', 'bottom']);

const defaultSizes = { left: 240, right: 280, bottom: 160 };
const defaultBounds = {
	left: { x: 0, y: 0, width: null, height: null },
	right: { x: 1, y: 0, width: null, height: null },
	bottom: { x: 0, y: 1, width: null, height: null },
};

/**
 * Clamp a floating coordinate to its fractional range.
 * @param {unknown} value Candidate coordinate.
 * @param {number} fallback Initial coordinate for this panel.
 * @returns {number} A position between zero and one.
 */
function fraction(value, fallback) {
	return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}

/**
 * Accept a positive floating dimension or retain its automatic size.
 * @param {unknown} value Candidate dimension in pixels.
 * @returns {number | null} Valid dimension or automatic sizing.
 */
function dimension(value) {
	return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Normalize floating geometry so saved layouts remain safe to restore.
 * @param {unknown} value Candidate bounds.
 * @param {'left' | 'right' | 'bottom'} id Panel identity.
 * @returns {{ x: number, y: number, width: number | null, height: number | null }} Normalized bounds.
 */
function bounds(value, id) {
	const source = value && typeof value === 'object' ? value : {};
	return {
		x: fraction(source.x, defaultBounds[id].x),
		y: fraction(source.y, defaultBounds[id].y),
		width: dimension(source.width),
		height: dimension(source.height),
	};
}

/**
 * Copy the public layout record before applying a user operation.
 * @param {object} layout Current layout.
 * @returns {object} Independent layout with copied panel records and stack.
 */
function copyLayout(layout) {
	return {
		panels: Object.fromEntries(Object.entries(layout.panels).map(([id, panel]) => [id, { ...panel, bounds: { ...panel.bounds } }])),
		sizes: { ...layout.sizes },
		floatingOrder: [...layout.floatingOrder],
	};
}

/**
 * Keep an occupied dock large enough for its panel after a relocation.
 * An explicitly collapsed dock stays collapsed until a panel moves into it.
 * @param {object} layout Mutable copy of the layout being normalized.
 * @param {string} id Panel identity.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @param {Record<string, { size?: number, minSize?: number }>} panelOptions Initial and minimum panel sizes.
 * @param {boolean} restoreCollapsed Whether a newly occupied zero-sized dock should open.
 * @returns {void}
 */
function ensureDockFits(layout, id, edge, panelOptions, restoreCollapsed) {
	const settings = panelOptions[id] || {};
	const minimum = Number.isFinite(settings.minSize) ? Math.max(0, settings.minSize) : 0;
	const preferred = Number.isFinite(settings.size) ? Math.max(minimum, settings.size) : Math.max(minimum, defaultSizes[edge]);
	if (layout.sizes[edge] > 0 && layout.sizes[edge] < minimum) layout.sizes[edge] = preferred;
	if (restoreCollapsed && layout.sizes[edge] === 0) layout.sizes[edge] = preferred;
}

/**
 * Build a serializable layout from optional saved state and available slots.
 * Duplicate dock assignments are moved into vacant regions during restore.
 * @param {object | null | undefined} input Saved layout supplied by an application.
 * @param {Array<'left' | 'right' | 'bottom'>} panelIds IDs with content slots.
 * @param {Record<string, { size?: number, minSize?: number }>} panelOptions Initial and minimum sizes keyed by source slot.
 * @returns {object} Complete, valid layout state.
 */
export function createDockLayout(input, panelIds, panelOptions = {}) {
	const ids = dockEdges.filter((id) => panelIds.includes(id));
	const panels = {};
	const occupied = new Set();

	for (const id of ids) {
		const source = input?.panels?.[id] || {};
		let dock = dockEdges.includes(source.dock) ? source.dock : id;
		let floating = source.floating === true;
		if (!floating && occupied.has(dock)) {
			const available = dockEdges.find((edge) => !occupied.has(edge));
			if (available) dock = available;
			else floating = true;
		}
		if (!floating) occupied.add(dock);
		panels[id] = { dock, floating, bounds: bounds(source.bounds, id) };
	}

	const sizes = {};
	for (const edge of dockEdges) {
		const size = input?.sizes?.[edge];
		sizes[edge] = Number.isFinite(size) && size >= 0 ? size : (panelOptions[edge]?.size ?? defaultSizes[edge]);
	}
	const layout = { panels, sizes, floatingOrder: [] };
	for (const id of ids) {
		if (!panels[id].floating) ensureDockFits(layout, id, panels[id].dock, panelOptions, false);
	}

	const floatingOrder = [];
	for (const id of [...(Array.isArray(input?.floatingOrder) ? input.floatingOrder : []), ...ids]) {
		if (panels[id]?.floating && !floatingOrder.includes(id)) floatingOrder.push(id);
	}
	return { panels, sizes, floatingOrder };
}

/**
 * Raise a floating panel without changing the relative order of the others.
 * @param {object} layout Current layout.
 * @param {string} id Panel identity.
 * @returns {object} Updated layout, or the original when already frontmost.
 */
export function raiseFloatingPanel(layout, id) {
	if (!layout.panels[id]?.floating || layout.floatingOrder.at(-1) === id) return layout;
	const next = copyLayout(layout);
	next.floatingOrder = next.floatingOrder.filter((entry) => entry !== id);
	next.floatingOrder.push(id);
	return next;
}

/**
 * Float a panel and bring it above the other floating panels.
 * @param {object} layout Current layout.
 * @param {string} id Panel identity.
 * @returns {object} Updated layout.
 */
export function floatDockPanel(layout, id) {
	if (!layout.panels[id]) return layout;
	const next = copyLayout(layout);
	next.panels[id].floating = true;
	next.floatingOrder = next.floatingOrder.filter((entry) => entry !== id);
	next.floatingOrder.push(id);
	return next;
}

/**
 * Dock a panel into an edge, moving an occupant into the newly vacant edge.
 * @param {object} layout Current layout.
 * @param {string} id Panel identity.
 * @param {'left' | 'right' | 'bottom'} edge Destination dock.
 * @param {Record<string, { size?: number, minSize?: number }>} panelOptions Initial and minimum sizes keyed by panel.
 * @returns {object} Updated layout, or the original for an invalid operation.
 */
export function dockPanelAt(layout, id, edge, panelOptions = {}) {
	if (!layout.panels[id] || !dockEdges.includes(edge)) return layout;
	if (!layout.panels[id].floating && layout.panels[id].dock === edge) return layout;
	const next = copyLayout(layout);
	const occupant = Object.keys(next.panels).find((other) => other !== id && !next.panels[other].floating && next.panels[other].dock === edge);
	if (occupant) {
		const remaining = new Set(Object.keys(next.panels)
			.filter((other) => other !== id && other !== occupant && !next.panels[other].floating)
			.map((other) => next.panels[other].dock));
		const available = [next.panels[id].dock, ...dockEdges].find((candidate) => candidate !== edge && !remaining.has(candidate));
		if (available) {
			next.panels[occupant].dock = available;
			ensureDockFits(next, occupant, available, panelOptions, true);
		}
		else {
			next.panels[occupant].floating = true;
			next.floatingOrder.push(occupant);
		}
	}
	next.panels[id].dock = edge;
	next.panels[id].floating = false;
	next.floatingOrder = next.floatingOrder.filter((entry) => entry !== id);
	ensureDockFits(next, id, edge, panelOptions, true);
	return next;
}

/**
 * Store a dock divider's current size for host-controlled persistence.
 * @param {object} layout Current layout.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @param {number} size Width or height in pixels.
 * @returns {object} Updated layout, or the original for an unchanged size.
 */
export function setDockSize(layout, edge, size) {
	if (!dockEdges.includes(edge) || !Number.isFinite(size) || size < 0 || layout.sizes[edge] === size) return layout;
	const next = copyLayout(layout);
	next.sizes[edge] = size;
	return next;
}

/**
 * Store the final position and size of a floating panel.
 * @param {object} layout Current layout.
 * @param {string} id Panel identity.
 * @param {object} value Floating bounds emitted after a gesture.
 * @returns {object} Updated layout, or the original for unchanged geometry.
 */
export function setFloatingBounds(layout, id, value) {
	if (!layout.panels[id]) return layout;
	const nextBounds = bounds(value, id);
	const previous = layout.panels[id].bounds;
	if (Object.keys(nextBounds).every((key) => nextBounds[key] === previous[key])) return layout;
	const next = copyLayout(layout);
	next.panels[id].bounds = nextBounds;
	return next;
}
