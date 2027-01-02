<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import DomIconButton from '../../components/icon-button/DomIconButton.vue';
import DomField from '../field/DomField.vue';
import { fieldProps } from '../field/fieldProps.js';
import { useField } from '../field/useField.js';
import { useTextareaAutosize } from '../textarea-input/useTextareaAutosize.js';

const MarkdownComposerEditor = defineAsyncComponent(() => import('./MarkdownComposerEditor.vue'));

defineOptions({
	__doc: {
		name: 'Textarea composer',
		tag: '<DomTextareaComposer>',
		description: 'An autosizing multiline field with attachment content, leading controls, trailing actions, and submit behavior inside one visual input.',
		icon: 'M5 6h14v10H9l-4 3V6Zm3 4h8M8 13h5',
		events: [
			{ name: 'update:modelValue', payload: 'string', description: 'Fired when the composer text changes.' },
			{ name: 'submit', payload: 'string', description: 'Fired with the current text when the built-in submit action is used.' },
			{ name: 'keydown', payload: 'KeyboardEvent', description: 'Fired before the built-in Enter key behavior runs.' },
			{ name: 'focus', payload: 'FocusEvent', description: 'Fired when the textarea receives focus.' },
			{ name: 'blur', payload: 'FocusEvent', description: 'Fired when the textarea loses focus.' },
		],
		slots: [
			{ name: 'attachments', payload: '{ value, disabled, readOnly }', description: 'File, image, reference, or context previews shown above the text.' },
			{ name: 'leading', payload: '{ value, submit, disabled }', description: 'Controls at the start of the bottom action row, such as add or tool buttons.' },
			{ name: 'actions', payload: '{ value, submit, disabled }', description: 'Additional controls before the built-in submit action.' },
			{ name: 'submit', payload: '{ submit, disabled, submitting, label, pressed }', description: 'Replace the built-in circular submit button. Bind pressed to DomButton or DomIconButton to retain keyboard submit feedback.' },
		],
		keyboard: [
			{ keys: 'Enter', action: 'Submit with button press feedback when submitOnEnter is enabled; otherwise insert a new line.' },
			{ keys: 'Shift + Enter', action: 'Insert a new line when submitOnEnter is enabled; otherwise submit with button press feedback. On touch screens Shift is ignored, so Return does what Enter does.' },
			{ keys: 'Cmd/Ctrl + Enter', action: 'Always submit with button press feedback, whatever submitOnEnter is set to.' },
		],
	},
});

const props = defineProps({
	...fieldProps,
	rows: {
		type: Number,
		default: 1,
		_edit: { group: 'Control props', min: 1, description: 'Minimum visible text rows.' },
	},
	autosize: {
		type: Boolean,
		default: true,
		_edit: { group: 'Control props', description: 'Grow and shrink the text area to match its content.' },
	},
	maxRows: {
		type: Number,
		default: 8,
		_edit: { group: 'Control props', min: 0, description: 'Maximum rows before text scrolls. Use 0 for no maximum.' },
	},
	markdown: {
		type: Boolean,
		default: false,
		_edit: { group: 'Control props', description: 'Edit formatted text inline and emit a Markdown string.' },
	},
	ariaLabel: {
		type: String,
		default: 'Message',
		_edit: { group: 'Control props', description: 'Accessible textarea label used when no visible field label is supplied.' },
	},
	showSubmit: {
		type: Boolean,
		default: true,
		_edit: { group: 'Submit props', description: 'Show the built-in circular submit action.' },
	},
	submitLabel: {
		type: String,
		default: 'Send message',
		_edit: { group: 'Submit props', description: 'Accessible label for the built-in submit action.' },
	},
	submitDisabled: {
		type: Boolean,
		default: false,
		_edit: { group: 'Submit props', description: 'Disable submission in addition to field and empty-value checks.' },
	},
	submitting: {
		type: Boolean,
		default: false,
		_edit: { group: 'Submit props', description: 'Show progress and block repeated submission.' },
	},
	submitOnEnter: {
		type: Boolean,
		default: true,
		_edit: { group: 'Submit props', description: 'When enabled, Enter submits and Shift + Enter adds a new line. When disabled, Enter adds a new line and Shift + Enter submits. Cmd/Ctrl + Enter always submits.' },
	},
	allowEmptySubmit: {
		type: Boolean,
		default: false,
		_edit: { group: 'Submit props', description: 'Allow attachment-only or control-defined submission when the text is empty.' },
	},
});
const emit = defineEmits(['update:modelValue', 'submit', 'keydown', 'focus', 'blur']);
const field = useField(props, emit, { idPrefix: 'dom-textarea-composer' });
const autosize = computed(() => props.autosize);
const rows = computed(() => props.rows);
const maxRows = computed(() => props.maxRows);
const text = computed(() => String(field.value.value ?? ''));
const markdownEditor = ref(null);
/** Password managers (Apple Passwords, 1Password, LastPass, Dashlane, Bitwarden) skip a message box. */
const NO_AUTOFILL = { autocomplete: 'off', 'data-1p-ignore': '', 'data-lpignore': 'true', 'data-form-type': 'other', 'data-bwignore': '' };
const editorAttributes = computed(() => ({
	...NO_AUTOFILL,
	id: field.id.value,
	'aria-invalid': field.invalid.value || undefined,
	'aria-describedby': field.describedBy.value || undefined,
	'aria-errormessage': field.errorId.value || undefined,
}));
const controlsDisabled = computed(() => (
	field.disabled.value
	|| field.readOnly.value
	|| props.submitting
));
const canSubmit = computed(() => (
	!controlsDisabled.value
	&& !props.submitDisabled
	&& (props.allowEmptySubmit || text.value.trim().length > 0)
));
const { textarea, resize } = useTextareaAutosize({
	value: field.value,
	autosize,
	rows,
	maxRows,
});
const submitPressed = ref(false);
let enterHeld = false;
let pressTimer;
let ownerWindow;

/**
 * Keeps quick submit shortcuts visible while retaining feedback for a held key.
 *
 * @returns {void}
 */
function pressSubmit() {
	clearTimeout(pressTimer);
	enterHeld = true;
	submitPressed.value = true;
	pressTimer = setTimeout(() => {
		pressTimer = undefined;
		if (!enterHeld) submitPressed.value = false;
	}, 150);
}

/**
 * Releases Enter feedback even if submission moved focus or disabled the field.
 *
 * @param {KeyboardEvent} event Native window keyup event.
 * @returns {void}
 */
function onKeyup(event) {
	if (event.key !== 'Enter') return;
	enterHeld = false;
	if (pressTimer === undefined) submitPressed.value = false;
}

/**
 * Clears pending feedback when focus leaves the composer or its window.
 *
 * @returns {void}
 */
function resetSubmitPress() {
	clearTimeout(pressTimer);
	pressTimer = undefined;
	enterHeld = false;
	submitPressed.value = false;
}

/**
 * Preserves field blur handling and cancels any outstanding Enter press.
 *
 * @param {FocusEvent} event Native textarea blur event.
 * @returns {void}
 */
function onBlur(event) {
	resetSubmitPress();
	field.onBlur(event);
}

/**
 * Observes key release and window blur in the textarea's owning document.
 *
 * @returns {void}
 */
function mountPressListeners() {
	ownerWindow = textarea.value?.ownerDocument.defaultView ?? window;
	ownerWindow?.addEventListener('keyup', onKeyup, true);
	ownerWindow?.addEventListener('blur', resetSubmitPress);
}

/**
 * Removes native listeners and timers when the composer is unmounted.
 *
 * @returns {void}
 */
function unmountPressListeners() {
	ownerWindow?.removeEventListener('keyup', onKeyup, true);
	ownerWindow?.removeEventListener('blur', resetSubmitPress);
	resetSubmitPress();
}

onMounted(mountPressListeners);
onBeforeUnmount(unmountPressListeners);

/**
 * Writes native composer input through the shared form-field contract.
 *
 * @param {InputEvent} event Native input event.
 * @returns {void}
 */
function onInput(event) {
	field.onInput(event.target.value);
	resize();
}

/**
 * Emits the current value when submission is available.
 *
 * @param {Event} [event] Native keyboard or click event that requested submission.
 * @returns {void}
 */
function submit(event) {
	if (!canSubmit.value) return;
	emit('submit', text.value, event);
}

/**
 * Whether the page is used by touch alone, as on a phone. On-screen keyboards report
 * Shift when they turn on capitals by themselves, such as after a full stop, so Shift
 * on Return is not something the person chose there.
 *
 * @returns {boolean} True when the main input is touch and nothing can hover.
 */
function touchKeyboard() {
	return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(hover: none) and (pointer: coarse)').matches);
}

/**
 * Exposes keyboard activity and applies the selected submit/newline shortcut pair.
 * Cmd/Ctrl + Enter submits in either mode.
 *
 * @param {KeyboardEvent} event Native keydown event.
 * @returns {void}
 */
function onKeydown(event) {
	emit('keydown', event);
	if (
		event.defaultPrevented
		|| event.isComposing
		|| event.key !== 'Enter'
		|| !(event.metaKey || event.ctrlKey) && (event.shiftKey && !touchKeyboard()) === props.submitOnEnter
	) return;
	event.preventDefault();
	if (event.repeat || enterHeld || !canSubmit.value) return;
	pressSubmit();
	submit(event);
}

/**
 * Moves focus to the current editor.
 *
 * @returns {void}
 */
function focus() {
	if (props.markdown) markdownEditor.value?.focus();
	else textarea.value?.focus();
}

defineExpose({ focus, resize });
</script>

<template>
	<DomField v-bind="field.fieldAttrs.value" :chrome="chrome">
		<div
			class="skin-input overflow-hidden p-0 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 data-[invalid]:focus-within:border-destructive data-[invalid]:focus-within:ring-destructive/25"
			:data-invalid="field.invalid.value ? '' : undefined"
			:aria-busy="submitting || undefined"
		>
			<div v-if="$slots.attachments" class="flex flex-wrap gap-2 px-3 pt-3">
				<slot
					name="attachments"
					:value="text"
					:disabled="field.disabled.value"
					:read-only="field.readOnly.value"
				/>
			</div>

			<template v-if="markdown">
				<input v-if="field.htmlName.value" type="hidden" :name="field.htmlName.value" :value="text" :disabled="field.disabled.value" />
				<MarkdownComposerEditor
					ref="markdownEditor"
					:text="text"
					:placeholder="placeholder"
					:rows="rows"
					:max-rows="maxRows"
					:autosize="autosize"
					:disabled="field.disabled.value"
					:read-only="field.readOnly.value"
					:attributes="{ ...editorAttributes, 'aria-label': label || ariaLabel, 'aria-required': required || undefined }"
					:handle-keydown="onKeydown"
					@update:text="field.onInput"
					@focus="field.onFocus"
					@blur="onBlur"
				/>
			</template>
			<textarea
				v-else
				ref="textarea"
				v-bind="editorAttributes"
				:name="field.htmlName.value"
				:value="text"
				:placeholder="placeholder"
				:rows="rows"
				:disabled="field.disabled.value || undefined"
				:readonly="field.readOnly.value || undefined"
				:required="required || undefined"
				:aria-label="label ? undefined : ariaLabel"
				:class="[
					'block w-full border-0 bg-transparent px-3 pb-2 pt-3 text-base leading-6 text-canvas-fg outline-none placeholder:text-muted-fg disabled:cursor-not-allowed disabled:opacity-50',
					autosize ? 'resize-none overflow-y-hidden' : 'resize-y',
				]"
				@input="onInput"
				@keydown="onKeydown"
				@focus="field.onFocus"
				@blur="onBlur"
			></textarea>

			<div
				v-if="$slots.leading || $slots.actions || showSubmit"
				class="flex min-h-10 flex-wrap items-end justify-end gap-x-2 gap-y-1 px-2 pb-2"
			>
				<div class="flex min-w-0 flex-[1_1_9rem] items-center gap-1 empty:basis-0">
					<slot name="leading" :value="text" :submit="submit" :disabled="controlsDisabled" />
				</div>
				<div class="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1">
					<slot name="actions" :value="text" :submit="submit" :disabled="controlsDisabled" />
					<slot
						v-if="showSubmit"
						name="submit"
						:submit="submit"
						:disabled="!canSubmit"
						:submitting="submitting"
						:label="submitLabel"
						:pressed="submitPressed"
					>
						<DomIconButton
							:label="submitLabel"
							:disabled="!canSubmit"
							:loading="submitting"
							:pressed="submitPressed"
							variant="primary"
							icon="M12 19V5m0 0-6 6m6-6 6 6"
							@click="submit"
						/>
					</slot>
				</div>
			</div>
		</div>
	</DomField>
</template>
