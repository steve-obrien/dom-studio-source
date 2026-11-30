<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue';
import DomButton from '../button/DomButton.vue';
import DomIconButton from '../icon-button/DomIconButton.vue';

const props = defineProps({
	edge: { type: String, required: true },
	title: { type: String, required: true },
	target: { type: String, required: true },
	floating: Boolean,
	active: Boolean,
});

const emit = defineEmits(['update:floating', 'activate']);
const titleId = useId();
const panel = ref(null);
const toggle = ref(null);
const x = ref(props.edge === 'right' ? 1 : 0);
const y = ref(props.edge === 'bottom' ? 1 : 0);
const width = ref(null);
const height = ref(null);
let drag = null;

// Align the same point on the panel and its container so resizing either keeps it in bounds.
const position = computed(() => ({
	left: `${x.value * 100}%`,
	top: `${y.value * 100}%`,
	translate: `${-x.value * 100}% ${-y.value * 100}%`,
	width: width.value === null ? undefined : `${width.value}px`,
	height: height.value === null ? undefined : `${height.value}px`,
}));

watch(() => props.floating, restoreFocus);

/**
 * Keep keyboard focus on the panel action once its dock or floating host is visible.
 * @returns {Promise<void>} Resolves after the panel has moved and focus is restored.
 */
async function restoreFocus() {
	drag = null;
	await nextTick();
	toggle.value?.$el.focus({ preventScroll: true });
}

/**
 * Capture a drag or resize gesture on a floating panel control.
 * @param {PointerEvent} event Pointer event on the control.
 * @param {'move' | 'resize'} mode How the pointer movement changes the panel.
 * @returns {void}
 */
function beginDrag(event, mode) {
	if (!props.floating || drag || !event.isPrimary || event.button !== 0) return;
	event.preventDefault();
	event.currentTarget.setPointerCapture(event.pointerId);
	drag = { id: event.pointerId, x: event.clientX, y: event.clientY, mode, ...geometry() };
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
	x.value = anchor(drag.left + dx, drag.hostWidth - drag.width);
	y.value = anchor(drag.top + dy, drag.hostHeight - drag.height);
}

/**
 * Read the panel and host from the same coordinate space before a change.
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
 * Change the floating size while keeping the top-left corner in place.
 * @param {ReturnType<typeof geometry>} start Geometry at the start of this resize.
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
 * Convert an offset to a bounded fraction of the room available to move.
 * @param {number} offset Desired pixel position from the host edge.
 * @param {number} room Available space in pixels.
 * @returns {number} Position from 0 (start) to 1 (end).
 */
function anchor(offset, room) {
	return Math.max(0, Math.min(1, offset / Math.max(1, room)));
}

/**
 * Resize from the focused corner control using the arrow keys.
 * @param {KeyboardEvent} event Key pressed on the corner control.
 * @returns {void}
 */
function resizeWithKey(event) {
	const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
	if (!delta) return;
	event.preventDefault();
	const step = event.shiftKey ? 36 : 12;
	resizePanel(geometry(), delta[0] * step, delta[1] * step);
}

/**
 * Forget pointer state when a drag control loses capture.
 * @param {PointerEvent} event Capture lifecycle event.
 * @returns {void}
 */
function endDrag(event) {
	if (drag?.id === event.pointerId) drag = null;
}

/**
 * Return the panel to its dock unless a child used Escape first.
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
	<Teleport :to="target" :disabled="!floating" defer>
		<section
			ref="panel"
			class="flex min-h-0 min-w-0 flex-col overflow-hidden bg-canvas"
			:class="floating
				? ['pointer-events-auto absolute h-72 max-h-full w-88 max-w-full rounded-xl border border-border shadow-xl', active && 'z-10']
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
				@lostpointercapture="endDrag"
			>
				<span :id="titleId" class="truncate text-sm font-semibold">{{ title }}</span>
				<DomButton
					ref="toggle"
					size="xs"
					variant="ghost"
					:aria-label="`${floating ? 'Dock' : 'Pop out'} ${title}`"
					@pointerdown.stop
					@click="emit('update:floating', !floating)"
				>{{ floating ? 'Dock' : 'Pop out' }}</DomButton>
			</header>
			<div class="min-h-0 flex-1 overflow-auto" :class="floating && 'pb-7'"><slot /></div>
			<DomIconButton
				v-if="floating"
				:label="`Resize ${title}`"
				icon="M19 8 8 19m11-6-6 6"
				size="xs"
				class="absolute right-0 bottom-0 cursor-nwse-resize touch-none"
				@pointerdown="beginDrag($event, 'resize')"
				@pointermove="moveDrag"
				@lostpointercapture="endDrag"
				@keydown="resizeWithKey"
			/>
		</section>
	</Teleport>
</template>
