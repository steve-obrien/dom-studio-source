<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue';
import DomButton from '../button/DomButton.vue';
import DomDropdown from '../dropdown/DomDropdown.vue';
import DomIconButton from '../icon-button/DomIconButton.vue';
import DomTooltip from '../tooltip/DomTooltip.vue';

const props = defineProps({
	edge: { type: String, required: true },
	dock: { type: String, required: true },
	title: { type: String, required: true },
	target: { type: String, required: true },
	floating: Boolean,
	bounds: { type: Object, required: true },
	iconControls: Boolean,
	floatResizable: { type: Boolean, default: true },
	zIndex: { type: Number, default: 0 },
});

const emit = defineEmits(['update:floating', 'dock', 'activate', 'bounds-change', 'drag-start', 'drag-position', 'drag-end', 'drag-cancel']);
const titleId = useId();
const panel = ref(null);
const toggle = ref(null);
const x = ref(props.bounds.x);
const y = ref(props.bounds.y);
const width = ref(props.bounds.width);
const height = ref(props.bounds.height);
const icons = {
	float: 'M13 4h7v7m0-7-9 9m8 1v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4',
	left: 'M3 5h18v14H3zM9 5v14',
	right: 'M3 5h18v14H3zM15 5v14',
	bottom: 'M3 5h18v14H3zM3 13h18',
};
const positionItems = [
	{ label: 'Float panel', value: 'float' },
	{ label: 'Dock left', value: 'left' },
	{ label: 'Dock right', value: 'right' },
	{ label: 'Dock bottom', value: 'bottom' },
];
const moveTriggerClass = computed(() => props.iconControls
	? 'inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-fg hover:bg-secondary hover:text-canvas-fg focus-visible:outline-2 focus-visible:outline-ring'
	: 'inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted-fg hover:bg-secondary hover:text-canvas-fg focus-visible:outline-2 focus-visible:outline-ring');
const toggleLabel = computed(() => `${props.floating ? 'Dock' : 'Pop out'} ${props.title}`);
let drag = null;

// Fractional anchors preserve placement when the workspace is resized.
const position = computed(() => ({
	left: `${x.value * 100}%`,
	top: `${y.value * 100}%`,
	translate: `${-x.value * 100}% ${-y.value * 100}%`,
	width: width.value === null ? undefined : `${width.value}px`,
	height: height.value === null ? undefined : `${height.value}px`,
	zIndex: props.zIndex,
}));

watch(() => props.bounds, syncBounds, { deep: true });
watch(() => [props.floating, props.dock], restoreFocus);

/**
 * Apply a restored floating rectangle without recreating the panel content.
 * @param {{ x: number, y: number, width: number | null, height: number | null }} value Saved bounds.
 * @returns {void}
 */
function syncBounds(value) {
	x.value = value.x;
	y.value = value.y;
	width.value = value.width;
	height.value = value.height;
}

/**
 * Read serializable floating geometry after a pointer or key operation.
 * @returns {{ x: number, y: number, width: number | null, height: number | null }} Current bounds.
 */
function currentBounds() {
	return { x: x.value, y: y.value, width: width.value, height: height.value };
}

/**
 * Restore keyboard focus after moving between dock and floating hosts.
 * @returns {Promise<void>} Resolves after the panel has moved and focus is restored.
 */
async function restoreFocus() {
	if (drag?.moved) emit('drag-cancel');
	drag = null;
	await nextTick();
	toggle.value?.$el.focus({ preventScroll: true });
}

/**
 * Route a menu selection to floating or a specific physical dock.
 * @param {'float' | 'left' | 'right' | 'bottom'} value Chosen position.
 * @returns {void}
 */
function selectPosition(value) {
	if (value === 'float') emit('update:floating', true);
	else emit('dock', value);
}

/**
 * Capture a drag or resize gesture on a floating panel control.
 * @param {PointerEvent} event Pointer event on the control.
 * @param {'move' | 'resize'} mode How pointer movement changes the panel.
 * @returns {void}
 */
function beginDrag(event, mode) {
	if (!props.floating || (mode === 'resize' && !props.floatResizable) || drag || !event.isPrimary || event.button !== 0) return;
	event.preventDefault();
	event.currentTarget.setPointerCapture(event.pointerId);
	drag = { id: event.pointerId, x: event.clientX, y: event.clientY, mode, moved: false, ...geometry() };
	emit('activate');
}

/**
 * Move or resize the panel within the workspace's available space.
 * @param {PointerEvent} event Captured pointer move.
 * @returns {void}
 */
function moveDrag(event) {
	if (drag?.id !== event.pointerId) return;
	const dx = event.clientX - drag.x;
	const dy = event.clientY - drag.y;
	if (drag.mode === 'resize') {
		resizePanel(drag, dx, dy);
		return;
	}
	if (!drag.moved && Math.hypot(dx, dy) < 4) return;
	if (!drag.moved) {
		drag.moved = true;
		emit('drag-start');
	}
	x.value = anchor(drag.left + dx, drag.hostWidth - drag.width);
	y.value = anchor(drag.top + dy, drag.hostHeight - drag.height);
	emit('drag-position', { x: event.clientX, y: event.clientY });
}

/**
 * Read panel and host geometry from their shared coordinate space.
 * @returns {{ hostWidth: number, hostHeight: number, left: number, top: number, width: number, height: number }} Panel geometry.
 */
function geometry() {
	const host = panel.value.parentElement.getBoundingClientRect();
	const box = panel.value.getBoundingClientRect();
	return {
		hostWidth: host.width, hostHeight: host.height,
		left: box.left - host.left, top: box.top - host.top,
		width: box.width, height: box.height,
	};
}

/**
 * Change floating size while keeping the top-left corner in place.
 * @param {ReturnType<typeof geometry>} start Geometry at the start of the resize.
 * @param {number} dx Horizontal size change in pixels.
 * @param {number} dy Vertical size change in pixels.
 * @returns {void}
 */
function resizePanel(start, dx, dy) {
	const maxWidth = start.hostWidth - start.left;
	const maxHeight = start.hostHeight - start.top;
	width.value = Math.min(maxWidth, Math.max(Math.min(176, maxWidth), start.width + dx));
	height.value = Math.min(maxHeight, Math.max(Math.min(120, maxHeight), start.height + dy));
	x.value = anchor(start.left, start.hostWidth - width.value);
	y.value = anchor(start.top, start.hostHeight - height.value);
}

/**
 * Convert an offset to a bounded fraction of the available room.
 * @param {number} offset Desired pixel position from the host edge.
 * @param {number} room Available space in pixels.
 * @returns {number} Position from zero to one.
 */
function anchor(offset, room) {
	return Math.max(0, Math.min(1, offset / Math.max(1, room)));
}

/**
 * Resize from the focused corner control using arrow keys.
 * @param {KeyboardEvent} event Key pressed on the corner control.
 * @returns {void}
 */
function resizeWithKey(event) {
	const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
	if (!delta) return;
	event.preventDefault();
	const step = event.shiftKey ? 36 : 12;
	resizePanel(geometry(), delta[0] * step, delta[1] * step);
	emit('bounds-change', currentBounds());
}

/**
 * Commit a completed gesture or clear drop feedback when capture is cancelled.
 * @param {PointerEvent} event Pointer or capture lifecycle event.
 * @returns {void}
 */
function endDrag(event) {
	if (drag?.id !== event.pointerId) return;
	const gesture = drag;
	if (event.type === 'pointerup') {
		moveDrag(event);
		emit('bounds-change', currentBounds());
		if (gesture.mode === 'move' && gesture.moved) emit('drag-end', { x: event.clientX, y: event.clientY });
	} else if (gesture.moved) emit('drag-cancel');
	drag = null;
}

/**
 * Return the panel to its last dock unless a child used Escape first.
 * @param {KeyboardEvent} event Escape keyboard event.
 * @returns {void}
 */
function dockOnEscape(event) {
	if (!props.floating || event.defaultPrevented) return;
	event.preventDefault();
	event.stopPropagation();
	emit('update:floating', false);
}
</script>

<template>
	<Teleport :to="target" :disabled="!floating && dock === edge" defer>
		<section
			ref="panel"
			class="flex min-h-0 min-w-0 flex-col overflow-hidden bg-canvas"
			:class="floating
				? 'pointer-events-auto absolute h-72 max-h-full w-88 max-w-full rounded-xl border border-border shadow-xl'
				: 'h-full w-full'"
			:style="floating ? position : {}"
			:role="floating ? 'dialog' : 'region'"
			:aria-labelledby="titleId"
			@pointerdown="floating && emit('activate')"
			@focusin="floating && emit('activate')"
			@keydown.esc="dockOnEscape"
		>
			<header
				class="flex min-h-10 shrink-0 items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3"
				:class="floating && 'cursor-move touch-none select-none'"
				@pointerdown="beginDrag($event, 'move')"
				@pointermove="moveDrag"
				@pointerup="endDrag"
				@pointercancel="endDrag"
				@lostpointercapture="endDrag"
			>
				<span :id="titleId" class="min-w-0 flex-1 truncate text-sm font-semibold">{{ title }}</span>
				<div class="flex shrink-0 items-center gap-1" @pointerdown.stop>
					<DomDropdown
						:items="positionItems"
						:focus-value="floating ? 'float' : dock"
						label="Move panel"
						align="right"
						:show-indicator="!iconControls"
						:trigger-class="moveTriggerClass"
						:title="iconControls ? `Move ${title}` : undefined"
						@select="selectPosition"
					>
						<template v-if="iconControls" #trigger>
							<svg viewBox="0 0 24 24" class="size-4 fill-current" aria-hidden="true">
								<circle cx="5" cy="12" r="1.5" />
								<circle cx="12" cy="12" r="1.5" />
								<circle cx="19" cy="12" r="1.5" />
							</svg>
							<span class="sr-only">Move {{ title }}</span>
						</template>
						<template v-if="iconControls" #item="{ item }">
							<span class="flex items-center gap-2">
								<svg viewBox="0 0 24 24" class="size-4 shrink-0 fill-none text-muted-fg" aria-hidden="true">
									<path :d="icons[item.value]" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
								</svg>
								{{ item.label }}
							</span>
						</template>
					</DomDropdown>
					<DomTooltip v-if="iconControls" class="flex" :text="toggleLabel" placement="bottom">
						<DomIconButton
							ref="toggle"
							size="xs"
							:label="toggleLabel"
							:icon="floating ? icons[dock] : icons.float"
							@click="emit('update:floating', !floating)"
						/>
					</DomTooltip>
					<DomButton
						v-else
						ref="toggle"
						size="xs"
						variant="ghost"
						:aria-label="toggleLabel"
						@click="emit('update:floating', !floating)"
					>{{ floating ? 'Dock' : 'Pop out' }}</DomButton>
				</div>
			</header>
			<div class="min-h-0 flex-1 overflow-auto" :class="floating && floatResizable && 'pb-7'"><slot /></div>
			<DomIconButton
				v-if="floating && floatResizable"
				:label="`Resize ${title}`"
				:title="iconControls ? `Resize ${title}` : undefined"
				icon="M19 8 8 19m11-6-6 6"
				size="xs"
				class="absolute right-0 bottom-0 cursor-nwse-resize touch-none"
				@pointerdown="beginDrag($event, 'resize')"
				@pointermove="moveDrag"
				@pointerup="endDrag"
				@pointercancel="endDrag"
				@lostpointercapture="endDrag"
				@keydown="resizeWithKey"
			/>
		</section>
	</Teleport>
</template>
