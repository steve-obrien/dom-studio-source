<script setup>
import { ref, useId, useSlots, watch } from 'vue';
import DomSplitterPanel from '../splitter-panel/DomSplitterPanel.vue';
import DockPanel from './DockPanel.vue';
import { createDockLayout, dockEdges, dockPanelAt, floatDockPanel, raiseFloatingPanel, setDockSize, setFloatingBounds } from './dockLayoutState.js';

/**
 * @typedef {object} DockPanelOptions
 * @property {string} [title] Visible panel title.
 * @property {number} [size] Initial docked width or height in pixels.
 * @property {number} [minSize] Minimum expanded docked width or height in pixels.
 * @property {boolean} [floatResizable] Allow the floating panel to resize. Defaults to true.
 */

/**
 * @typedef {object} DockFloatingBounds
 * @property {number} x Horizontal position as a fraction of available room, from zero to one.
 * @property {number} y Vertical position as a fraction of available room, from zero to one.
 * @property {number | null} width Floating width in pixels, or null for the default width.
 * @property {number | null} height Floating height in pixels, or null for the default height.
 */

/**
 * @typedef {object} DockPanelState
 * @property {'left' | 'right' | 'bottom'} dock Current dock, or the return dock while floating.
 * @property {boolean} floating Whether the panel is above the workspace.
 * @property {DockFloatingBounds} bounds Last floating position and size.
 */

/**
 * @typedef {object} DockLayoutState
 * @property {Partial<Record<'left' | 'right' | 'bottom', DockPanelState>>} panels State keyed by the source slot of each panel.
 * @property {Record<'left' | 'right' | 'bottom', number>} sizes Physical dock widths and bottom height in pixels.
 * @property {Array<'left' | 'right' | 'bottom'>} floatingOrder Floating panel IDs from back to front.
 */

defineOptions({
	__doc: {
		name: 'Dock layout',
		tag: '<DomDockLayout>',
		description: 'A bounded app workspace with resizable left, right, and bottom docks. Panels can float, stack by focus, and return to any dock without losing their mounted content.',
		icon: 'M3 4h18v16H3zM8 4v16M8 15h13',
		slots: [
			{ name: 'default', description: 'Central workspace content.' },
			{ name: 'left', description: 'Panel content identified as left; it can later move to any dock.' },
			{ name: 'right', description: 'Panel content identified as right; it can later move to any dock.' },
			{ name: 'bottom', description: 'Panel content identified as bottom; it can later move to any dock.' },
		],
		events: [
			{ name: 'update:layout', payload: 'DockLayoutState', description: 'Emitted when a panel floats, docks, moves, resizes, or comes to the front. Bind v-model:layout to save and restore the workspace.' },
		],
		keyboard: [
			{ keys: 'Arrow keys', action: 'Resize from a focused dock divider or floating resize control. Hold Shift for larger steps.' },
			{ keys: 'Enter', action: 'Collapse or restore a dock from its focused divider.' },
			{ keys: 'Move menu', action: 'Choose a dock position or float the panel without dragging.' },
			{ keys: 'Escape', action: 'Return a floating panel to its last dock when focus is inside the panel.' },
		],
	},
});

const props = defineProps({
	panels: {
		type: Object,
		default: () => ({}),
		_edit: { description: 'Settings keyed by the original left, right, or bottom slot. Each accepts title, size, minSize, and floatResizable.' },
	},
	layout: {
		type: Object,
		default: null,
		_edit: { description: 'Optional controlled layout with panel locations, floating bounds, dock sizes, and back-to-front order.' },
	},
	iconControls: {
		type: Boolean,
		default: false,
		_edit: { description: 'Use compact icons for the panel position menu and pop out or dock action.' },
	},
	minWorkspaceWidth: {
		type: Number,
		default: 280,
		_edit: { description: 'Minimum workspace width in pixels.' },
	},
	minWorkspaceHeight: {
		type: Number,
		default: 180,
		_edit: { description: 'Minimum workspace height in pixels.' },
	},
});

const emit = defineEmits(['update:layout']);
const defaults = {
	left: { title: 'Navigation', size: 240, minSize: 160, floatResizable: true },
	right: { title: 'Inspector', size: 280, minSize: 180, floatResizable: true },
	bottom: { title: 'Activity', size: 160, minSize: 100, floatResizable: true },
};
const slots = useSlots();
const panelIds = dockEdges.filter((edge) => Boolean(slots[edge]));
const rootId = useId();
const root = ref(null);
const draggingPanel = ref('');
const dropTarget = ref('');
const floatingTarget = `#${rootId}-floating-docks`;
const dockTargets = Object.fromEntries(dockEdges.map((edge) => [edge, `#${rootId}-dock-${edge}`]));
const panelOptions = Object.fromEntries(panelIds.map((id) => [id, { size: option(id, 'size'), minSize: option(id, 'minSize') }]));
const state = ref(createDockLayout(props.layout, panelIds, panelOptions));

watch(() => props.layout, syncExternalLayout, { deep: true });

/**
 * Resolve a panel option against the defaults for its original slot.
 * @param {'left' | 'right' | 'bottom'} id Panel identity.
 * @param {'title' | 'size' | 'minSize' | 'floatResizable'} key Setting name.
 * @returns {string | number | boolean} Resolved setting.
 */
function option(id, key) {
	return props.panels?.[id]?.[key] ?? defaults[id][key];
}

/**
 * Adopt an application-supplied layout without echoing our own emitted state.
 * @param {DockLayoutState | null} value Controlled layout value.
 * @returns {void}
 */
function syncExternalLayout(value) {
	const next = createDockLayout(value, panelIds, panelOptions);
	if (JSON.stringify(next) !== JSON.stringify(state.value)) state.value = next;
}

/**
 * Commit one immutable layout transition and emit an independent public value.
 * @param {DockLayoutState} next New layout state.
 * @returns {void}
 */
function commit(next) {
	if (next === state.value) return;
	state.value = next;
	emit('update:layout', createDockLayout(next, panelIds, panelOptions));
}

/**
 * Find the mounted panel currently attached to a physical dock.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @returns {string | undefined} Source-slot identity of the occupant.
 */
function panelAt(edge) {
	return panelIds.find((id) => !state.value.panels[id].floating && state.value.panels[id].dock === edge);
}

/**
 * Return a track size only while its dock contains a panel.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @returns {number} Track width or height in pixels.
 */
function dockSize(edge) {
	return panelAt(edge) ? state.value.sizes[edge] : 0;
}

/**
 * Resolve the minimum expanded size of the dock's current occupant.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @returns {number} Minimum expanded width or height.
 */
function minDockSize(edge) {
	const id = panelAt(edge);
	return id ? option(id, 'minSize') : 0;
}

/**
 * Move a panel above the workspace or return it to its last dock.
 * @param {string} id Panel identity.
 * @param {boolean} floating Requested floating state.
 * @returns {void}
 */
function setFloating(id, floating) {
	if (floating) commit(floatDockPanel(state.value, id));
	else movePanel(id, state.value.panels[id].dock);
}

/**
 * Dock a panel into the requested edge, swapping an existing occupant into a vacancy.
 * @param {string} id Panel identity.
 * @param {'left' | 'right' | 'bottom'} edge Destination dock.
 * @returns {void}
 */
function movePanel(id, edge) {
	commit(dockPanelAt(state.value, id, edge, panelOptions));
}

/**
 * Keep focus and pointer activity above every other floating panel.
 * @param {string} id Panel identity.
 * @returns {void}
 */
function activatePanel(id) {
	commit(raiseFloatingPanel(state.value, id));
}

/**
 * Persist the final floating rectangle after pointer or keyboard resizing.
 * @param {string} id Panel identity.
 * @param {DockFloatingBounds} value Floating bounds.
 * @returns {void}
 */
function updateBounds(id, value) {
	commit(setFloatingBounds(state.value, id, value));
}

/**
 * Store a divider's emitted dock size.
 * @param {'left' | 'right' | 'bottom'} edge Physical dock.
 * @param {number} size Size in pixels.
 * @returns {void}
 */
function updateDockSize(edge, size) {
	commit(setDockSize(state.value, edge, size));
}

/**
 * Resolve the Teleport host for a panel at its current location.
 * @param {string} id Panel identity.
 * @returns {string} CSS selector for the current dock or floating layer.
 */
function panelTarget(id) {
	return state.value.panels[id].floating ? floatingTarget : dockTargets[state.value.panels[id].dock];
}

/**
 * Return a stable stacking level that follows the floating focus order.
 * @param {string} id Panel identity.
 * @returns {number} One-based stacking level.
 */
function stackingLevel(id) {
	return state.value.floatingOrder.indexOf(id) + 1;
}

/**
 * Begin showing the available docking zones during a floating move.
 * @param {string} id Dragged panel identity.
 * @returns {void}
 */
function beginPanelMove(id) {
	draggingPanel.value = id;
	dropTarget.value = '';
	activatePanel(id);
}

/**
 * Find the edge zone under a pointer inside this layout's bounds.
 * @param {number} clientX Pointer viewport X coordinate.
 * @param {number} clientY Pointer viewport Y coordinate.
 * @returns {'left' | 'right' | 'bottom' | ''} Active drop zone.
 */
function zoneAt(clientX, clientY) {
	const box = root.value?.getBoundingClientRect();
	if (!box || clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) return '';
	const x = clientX - box.left;
	const y = clientY - box.top;
	const side = Math.min(160, Math.max(72, box.width * 0.18));
	const bottom = Math.min(110, Math.max(64, box.height * 0.24));
	if (y >= box.height - bottom) return 'bottom';
	if (x <= side) return 'left';
	if (x >= box.width - side) return 'right';
	return '';
}

/**
 * Highlight the dock region currently under a floating panel drag.
 * @param {{ x: number, y: number }} point Pointer viewport position.
 * @returns {void}
 */
function movePanelDrag(point) {
	dropTarget.value = zoneAt(point.x, point.y);
}

/**
 * Dock on an edge drop or leave the panel floating in its new position.
 * @param {string} id Dragged panel identity.
 * @param {{ x: number, y: number }} point Final pointer viewport position.
 * @returns {void}
 */
function finishPanelMove(id, point) {
	const edge = zoneAt(point.x, point.y);
	draggingPanel.value = '';
	dropTarget.value = '';
	if (edge) movePanel(id, edge);
}

/**
 * Remove drop feedback after a cancelled pointer gesture.
 * @returns {void}
 */
function cancelPanelMove() {
	draggingPanel.value = '';
	dropTarget.value = '';
}
</script>

<template>
	<div ref="root" class="dom-dock-layout relative isolate min-h-0 min-w-0 overflow-hidden bg-canvas text-canvas-fg">
		<DomSplitterPanel
			class="h-full"
			orientation="vertical"
			flush
			:start-size="0"
			:min-start="0"
			:start-handle-size="0"
			:end-size="dockSize('bottom')"
			:min-end="minDockSize('bottom')"
			:min-main="minWorkspaceHeight"
			:end-collapsible="Boolean(panelAt('bottom'))"
			:end-handle-size="panelAt('bottom') ? 8 : 0"
			@update:end-size="updateDockSize('bottom', $event)"
		>
			<div class="h-full overflow-x-auto">
				<DomSplitterPanel
					class="h-full"
					flush
					:start-size="dockSize('left')"
					:end-size="dockSize('right')"
					:min-start="minDockSize('left')"
					:min-end="minDockSize('right')"
					:min-main="minWorkspaceWidth"
					:start-collapsible="Boolean(panelAt('left'))"
					:end-collapsible="Boolean(panelAt('right'))"
					:start-handle-size="panelAt('left') ? 8 : 0"
					:end-handle-size="panelAt('right') ? 8 : 0"
					@update:start-size="updateDockSize('left', $event)"
					@update:end-size="updateDockSize('right', $event)"
				>
					<template #start>
						<div :id="dockTargets.left.slice(1)" class="h-full min-h-0 w-full">
							<DockPanel
								v-if="$slots.left"
								edge="left"
								:dock="state.panels.left.dock"
								:title="option('left', 'title')"
								:target="panelTarget('left')"
								:floating="state.panels.left.floating"
								:bounds="state.panels.left.bounds"
								:icon-controls="iconControls"
								:float-resizable="option('left', 'floatResizable')"
								:z-index="stackingLevel('left')"
								@update:floating="setFloating('left', $event)"
								@dock="movePanel('left', $event)"
								@activate="activatePanel('left')"
								@bounds-change="updateBounds('left', $event)"
								@drag-start="beginPanelMove('left')"
								@drag-position="movePanelDrag"
								@drag-end="finishPanelMove('left', $event)"
								@drag-cancel="cancelPanelMove"
							><slot name="left" /></DockPanel>
						</div>
					</template>

					<div class="h-full min-h-0 overflow-auto"><slot /></div>

					<template #end>
						<div :id="dockTargets.right.slice(1)" class="h-full min-h-0 w-full">
							<DockPanel
								v-if="$slots.right"
								edge="right"
								:dock="state.panels.right.dock"
								:title="option('right', 'title')"
								:target="panelTarget('right')"
								:floating="state.panels.right.floating"
								:bounds="state.panels.right.bounds"
								:icon-controls="iconControls"
								:float-resizable="option('right', 'floatResizable')"
								:z-index="stackingLevel('right')"
								@update:floating="setFloating('right', $event)"
								@dock="movePanel('right', $event)"
								@activate="activatePanel('right')"
								@bounds-change="updateBounds('right', $event)"
								@drag-start="beginPanelMove('right')"
								@drag-position="movePanelDrag"
								@drag-end="finishPanelMove('right', $event)"
								@drag-cancel="cancelPanelMove"
							><slot name="right" /></DockPanel>
						</div>
					</template>
				</DomSplitterPanel>
			</div>

			<template #end>
				<div :id="dockTargets.bottom.slice(1)" class="h-full min-h-0 w-full">
					<DockPanel
						v-if="$slots.bottom"
						edge="bottom"
						:dock="state.panels.bottom.dock"
						:title="option('bottom', 'title')"
						:target="panelTarget('bottom')"
						:floating="state.panels.bottom.floating"
						:bounds="state.panels.bottom.bounds"
						:icon-controls="iconControls"
						:float-resizable="option('bottom', 'floatResizable')"
						:z-index="stackingLevel('bottom')"
						@update:floating="setFloating('bottom', $event)"
						@dock="movePanel('bottom', $event)"
						@activate="activatePanel('bottom')"
						@bounds-change="updateBounds('bottom', $event)"
						@drag-start="beginPanelMove('bottom')"
						@drag-position="movePanelDrag"
						@drag-end="finishPanelMove('bottom', $event)"
						@drag-cancel="cancelPanelMove"
					><slot name="bottom" /></DockPanel>
				</div>
			</template>
		</DomSplitterPanel>
		<div v-if="draggingPanel" class="pointer-events-none absolute inset-0 z-10 text-xs font-semibold" aria-hidden="true">
			<div class="absolute inset-y-0 left-0 flex w-[18%] min-w-[72px] max-w-[160px] items-center justify-center border-2 border-dashed transition-colors" :class="dropTarget === 'left' ? 'border-primary bg-primary/20 text-primary' : 'border-border/70 bg-secondary/50 text-muted-fg'">Dock left</div>
			<div class="absolute inset-y-0 right-0 flex w-[18%] min-w-[72px] max-w-[160px] items-center justify-center border-2 border-dashed transition-colors" :class="dropTarget === 'right' ? 'border-primary bg-primary/20 text-primary' : 'border-border/70 bg-secondary/50 text-muted-fg'">Dock right</div>
			<div class="absolute inset-x-0 bottom-0 flex h-[24%] min-h-[64px] max-h-[110px] items-center justify-center border-2 border-dashed transition-colors" :class="dropTarget === 'bottom' ? 'border-primary bg-primary/20 text-primary' : 'border-border/70 bg-secondary/50 text-muted-fg'">Dock bottom</div>
		</div>
		<div :id="floatingTarget.slice(1)" class="pointer-events-none absolute inset-3 z-20" />
	</div>
</template>

<style scoped>
@layer components {
	/* Fill a sized parent by default and let the host's height utilities override this. */
	.dom-dock-layout {
		height: 100%;
	}
}
</style>
