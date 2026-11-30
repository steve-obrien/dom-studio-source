<script setup>
import { reactive, ref, useId, useSlots } from 'vue';
import DomSplitterPanel from '../splitter-panel/DomSplitterPanel.vue';
import DockPanel from './DockPanel.vue';

/**
 * @typedef {object} DockPanelOptions
 * @property {string} [title] Visible panel title.
 * @property {number} [size] Initial docked width or height in pixels.
 * @property {number} [minSize] Minimum expanded docked width or height in pixels.
 */

defineOptions({
	__doc: {
		name: 'Dock layout',
		tag: '<DomDockLayout>',
		description: 'A workspace with resizable left, right, and bottom docks. Panels can float above the workspace and return to their docks with their content still mounted.',
		icon: 'M3 4h18v16H3zM8 4v16M8 15h13',
		slots: [
			{ name: 'default', description: 'Central workspace content.' },
			{ name: 'left', description: 'Content for an optional left dock.' },
			{ name: 'right', description: 'Content for an optional right dock.' },
			{ name: 'bottom', description: 'Content for an optional bottom dock.' },
		],
		keyboard: [
			{ keys: 'Arrow keys', action: 'Resize from a focused dock divider or floating resize control. Hold Shift for larger steps.' },
			{ keys: 'Enter', action: 'Collapse or restore a dock from its focused divider.' },
			{ keys: 'Escape', action: 'Return a floating panel to its dock when focus is inside the panel.' },
		],
	},
});

const props = defineProps({
	panels: {
		type: Object,
		default: () => ({}),
		_edit: { description: 'Optional settings keyed by left, right, or bottom. Each accepts title, size, and minSize. A named slot enables its dock.' },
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

const defaults = {
	left: { title: 'Navigation', size: 240, minSize: 160 },
	right: { title: 'Inspector', size: 280, minSize: 180 },
	bottom: { title: 'Activity', size: 160, minSize: 100 },
};
const sideDocks = { start: 'left', end: 'right' };
const slots = useSlots();
const floatingTarget = `#${useId()}-floating-docks`;
const dockSizes = reactive({});
const floating = reactive({});
const activeFloating = ref('');

/**
 * Resolve an optional dock setting against the defaults for its edge.
 * @param {'left' | 'right' | 'bottom'} edge Dock position.
 * @param {'title' | 'size' | 'minSize'} key Setting name.
 * @returns {string | number} Resolved setting.
 */
function option(edge, key) {
	return props.panels?.[edge]?.[key] ?? defaults[edge][key];
}

/**
 * Determine whether a pane participates in the split layout.
 * @param {'left' | 'right' | 'bottom'} edge Dock position.
 * @returns {boolean} Whether the dock has content and is attached.
 */
function isDocked(edge) {
	return Boolean(slots[edge]) && !floating[edge];
}

/**
 * Reserve space for attached content and keep its last size while floating.
 * @param {'left' | 'right' | 'bottom'} edge Dock position.
 * @returns {number} Current track size in pixels.
 */
function dockSize(edge) {
	return isDocked(edge) ? (dockSizes[edge] ?? option(edge, 'size')) : 0;
}

/**
 * Move a pane between its dock and the workspace overlay.
 * @param {'left' | 'right' | 'bottom'} edge Dock position.
 * @param {boolean} value Whether the pane should float.
 * @returns {void}
 */
function setFloating(edge, value) {
	floating[edge] = value;
	if (value) activeFloating.value = edge;
}
</script>

<template>
	<div class="relative isolate h-full min-h-0 min-w-0 overflow-hidden bg-canvas text-canvas-fg">
		<DomSplitterPanel
			class="h-full"
			orientation="vertical"
			flush
			:start-size="0"
			:min-start="0"
			:start-handle-size="0"
			:end-size="dockSize('bottom')"
			:min-end="$slots.bottom ? option('bottom', 'minSize') : 0"
			:min-main="minWorkspaceHeight"
			:end-collapsible="Boolean($slots.bottom)"
			:end-handle-size="isDocked('bottom') ? 8 : 0"
			@update:end-size="dockSizes.bottom = $event"
		>
			<div class="h-full overflow-x-auto">
				<DomSplitterPanel
					class="h-full"
					flush
					:start-size="dockSize('left')"
					:end-size="dockSize('right')"
					:min-start="$slots.left ? option('left', 'minSize') : 0"
					:min-end="$slots.right ? option('right', 'minSize') : 0"
					:min-main="minWorkspaceWidth"
					:start-collapsible="Boolean($slots.left)"
					:end-collapsible="Boolean($slots.right)"
					:start-handle-size="isDocked('left') ? 8 : 0"
					:end-handle-size="isDocked('right') ? 8 : 0"
					@update:start-size="dockSizes.left = $event"
					@update:end-size="dockSizes.right = $event"
				>
					<template v-for="(edge, side) in sideDocks" #[side]>
						<DockPanel
							v-if="$slots[edge]"
							:edge="edge"
							:title="option(edge, 'title')"
							:target="floatingTarget"
							:floating="floating[edge]"
							:active="activeFloating === edge"
							@update:floating="setFloating(edge, $event)"
							@activate="activeFloating = edge"
						><slot :name="edge" /></DockPanel>
					</template>

					<div class="h-full min-h-0 overflow-auto"><slot /></div>
				</DomSplitterPanel>
			</div>

			<template #end>
				<DockPanel
					v-if="$slots.bottom"
					edge="bottom"
					:title="option('bottom', 'title')"
					:target="floatingTarget"
					:floating="floating.bottom"
					:active="activeFloating === 'bottom'"
					@update:floating="setFloating('bottom', $event)"
					@activate="activeFloating = 'bottom'"
				><slot name="bottom" /></DockPanel>
			</template>
		</DomSplitterPanel>
		<div :id="floatingTarget.slice(1)" class="pointer-events-none absolute inset-3 z-20" />
	</div>
</template>
