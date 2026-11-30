<script setup>
import DomStudioLayout from '../../_layout/DomStudioLayout.vue';
import DocPage from '../../_layout/DocPage.vue';
import DocSection from '../../_layout/DocSection.vue';
import Example from '../../_layout/docs/Example.vue';
import Playground from '../../_layout/docs/Playground.vue';
import CodePanel from '../../_layout/docs/CodePanel.vue';
import ComponentProps from '../../_layout/docs/ComponentProps.vue';
import ComponentSlots from '../../_layout/docs/ComponentSlots.vue';
import ComponentEvents from '../../_layout/docs/ComponentEvents.vue';
import ComponentKeyboard from '../../_layout/docs/ComponentKeyboard.vue';
import RelatedComponents from '../../_layout/docs/RelatedComponents.vue';
import { DomDialog } from '../../lib/vue';

import PlaygroundDialog from './examples/Playground.vue';
import PlaygroundDialogSrc from './examples/Playground.vue?raw';
import Delete from './examples/Delete.vue';
import DeleteSrc from './examples/Delete.vue?raw';
import TermsScroll from './examples/TermsScroll.vue';
import TermsScrollSrc from './examples/TermsScroll.vue?raw';
import EditPostDialog from './examples/EditPostDialog.vue';
import EditPostDialogSrc from './examples/EditPostDialog.vue?raw';
import Nested from './examples/Nested.vue';
import NestedSrc from './examples/Nested.vue?raw';
import Programmatic from './examples/Programmatic.vue';
import ProgrammaticSrc from './examples/Programmatic.vue?raw';
import ProgrammaticDialogs from './examples/ProgrammaticDialogs.vue';
import ProgrammaticDialogsSrc from './examples/ProgrammaticDialogs.vue?raw';
import Custom from './examples/Custom.vue';
import CustomSrc from './examples/Custom.vue?raw';
import CompanionAssistant from './examples/CompanionAssistant.vue';
import CompanionAssistantSrc from './examples/CompanionAssistant.vue?raw';
import CompanionReference from './examples/CompanionReference.vue';
import CompanionReferenceSrc from './examples/CompanionReference.vue?raw';
import ChromeEffects from './examples/ChromeEffects.vue';
import ChromeEffectsSrc from './examples/ChromeEffects.vue?raw';

const doc = DomDialog.__doc;
const lifecycleSource = `<script setup>
import { ref } from 'vue';
import { DomDialog } from '@getdom/studio/vue';

const open = ref(false);
const selectedCustomer = ref(null);
const draft = ref(null);

/**
 * Create an editable dialog draft before the panel is shown.
 *
 * @returns {void}
 */
function prepareDialogData() {
	if (!selectedCustomer.value) return;
	draft.value = { ...selectedCustomer.value };
}

/**
 * Release retained dialog data after the close animation has finished.
 *
 * @returns {void}
 */
function resetDialogData() {
	draft.value = null;
}
<\\/script>

<template>
	<DomDialog
		v-model="open"
		title="Edit customer"
		@before-open="prepareDialogData"
		@close-complete="resetDialogData"
	>
		<CustomerForm v-if="draft" v-model="draft" />
	</DomDialog>
</template>`;
</script>

<template>
	<DomStudioLayout>
		<DocPage :name="doc.name" :tagline="doc.description" :tag="doc.tag">
			<DocSection eyebrow="Playground" title="Try every prop live">
				<Playground
					:component="PlaygroundDialog"
					:source="PlaygroundDialogSrc"
					:inspect="DomDialog"
					filename="Playground.vue"
					title="Dialog playground"
					description="Edit any prop on the right — open the dialog with the trigger to preview title, description, and footer actions. Source shows the SFC you would write; Data shows the live props object."
				/>
			</DocSection>

			<DocSection eyebrow="Look & feel" title="Surface, light, and motion">
				<Example
					:source="ChromeEffectsSrc"
					filename="ChromeEffects.vue"
					description="Three treatments for the dialog itself: frosted glass, an aurora glow, and a cinematic dark surface. Open each to compare the chrome, backdrop, shadows, and entry/exit motion with the same content."
				>
					<ChromeEffects />
				</Example>
			</DocSection>

			<DocSection eyebrow="Styling" title="Make the chrome your own">
				<p class="text-sm leading-relaxed text-muted-fg">
					Set CSS custom properties on a DomDialog instance to give it its own surface and motion.
					The existing skin-overlay tokens control the panel’s fill, border, shadow, and glass effect.
					The dialog tokens below control its shape, native backdrop, and transition. Omit them to keep the default appearance.
					The examples use theme colours and respect reduced-motion preferences.
				</p>
				<div class="mt-5 overflow-x-auto rounded-xl border border-border">
					<table class="w-full text-left text-xs">
						<thead class="bg-secondary/40 text-muted-fg"><tr><th scope="col" class="px-4 py-3 font-medium">CSS custom property</th><th scope="col" class="px-4 py-3 font-medium">Controls</th></tr></thead>
						<tbody class="divide-y divide-border text-canvas-fg">
							<tr v-for="token in [
								{ name: '--skin-overlay-bg / --skin-overlay-bg-image', detail: 'Panel fill and layered gradients.' },
								{ name: '--skin-overlay-border / --skin-overlay-shadow', detail: 'Panel edge, inset highlights, and outer glow.' },
								{ name: '--skin-overlay-backdrop', detail: 'Backdrop filter through the panel surface, such as blur(32px).' },
								{ name: '--dom-dialog-radius', detail: 'Panel corner radius. Default: 1rem.' },
								{ name: '--dom-dialog-backdrop-background', detail: 'Page dimming, tint, or vignette. Default: 50% black.' },
								{ name: '--dom-dialog-backdrop-filter', detail: 'Page blur and saturation. Default: blur(4px).' },
								{ name: '--dom-dialog-from-transform', detail: 'Entry start and exit end transform. Default: translateY(10px) scale(0.96).' },
								{ name: '--dom-dialog-from-filter', detail: 'Entry start and exit end filter. Default: blur(1px).' },
								{ name: '--dom-dialog-duration / --dom-dialog-easing', detail: 'Panel transition timing. Defaults retain the standard 180–240ms transition.' },
								{ name: '--dom-dialog-backdrop-duration', detail: 'Backdrop transition timing. Default: 140ms.' },
							]" :key="token.name"><th scope="row" class="px-4 py-3 font-mono font-normal">{{ token.name }}</th><td class="min-w-56 px-4 py-3 leading-relaxed text-muted-fg">{{ token.detail }}</td></tr>
						</tbody>
					</table>
				</div>
			</DocSection>

			<DocSection eyebrow="Demo" title="Delete confirmation">
				<Example
					:source="DeleteSrc"
					filename="Delete.vue"
					description="A destructive action pattern — title, description, body copy, and footer buttons bound with v-model."
				>
					<Delete />
				</Example>
			</DocSection>

			<DocSection eyebrow="Demo" title="Scrollable terms">
				<Example
					:source="TermsScrollSrc"
					filename="TermsScroll.vue"
					description="A long-form agreement pattern that keeps the dialog footer visible while the terms scroll inside the dialog body."
				>
					<TermsScroll />
				</Example>
			</DocSection>

			<DocSection eyebrow="Demo" title="Wide edit form">
				<Example
					:source="EditPostDialogSrc"
					filename="EditPostDialog.vue"
					description="A near-full-page dialog for dense editorial workflows — custom width and height keep form fields scrollable while the action footer stays available."
				>
					<EditPostDialog />
				</Example>
			</DocSection>

			<DocSection eyebrow="Companion" title="Contextual AI assistant">
				<Example
					:source="CompanionAssistantSrc"
					filename="CompanionAssistant.vue"
					description="A controlled companion beside a wide editorial dialog. On narrow screens it covers the main panel, consumes the first Escape press, and returns focus to the AI chat trigger when closed. Suggestions remain application-owned and update the same form setter used by manual edits."
				>
					<CompanionAssistant />
				</Example>
			</DocSection>

			<DocSection eyebrow="Companion" title="Contextual reference panel">
				<Example
					:source="CompanionReferenceSrc"
					filename="CompanionReference.vue"
					description="The companion is content-agnostic. This settings example uses a narrower reference surface and a different overlay breakpoint without adding another drawer or dialog lifecycle."
				>
					<CompanionReference />
				</Example>
			</DocSection>

			<DocSection eyebrow="Lifecycle" title="Prepare data before opening">
				<div class="space-y-4 text-sm leading-relaxed text-muted-fg">
					<p>
						When a dialog renders selected row data or a form draft, avoid clearing that data in the same tick that closes the dialog.
						Vue will re-render the slot while the leave transition is still visible, which can make the panel shrink or flash empty content.
					</p>
					<p>
						Use <code class="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-canvas-fg">before-open</code> to create the fresh draft or snapshot before the panel appears.
						Then use <code class="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-canvas-fg">close-complete</code> to release that retained data after the close transition has finished.
					</p>
				</div>
				<div class="mt-5 overflow-hidden rounded-xl border border-border bg-canvas">
					<CodePanel
						:source="lifecycleSource"
						filename="DialogLifecycle.vue"
						:border-top="false"
					/>
				</div>
			</DocSection>

			<DocSection eyebrow="Demo" title="Programmatic control">
				<Example
					:source="ProgrammaticSrc"
					filename="Programmatic.vue"
					description="Omit the trigger slot — open, close, or toggle via a template ref, or drive state with v-model."
				>
					<Programmatic />
				</Example>
			</DocSection>

			<DocSection eyebrow="Demo" title="Programmatic dialogs">
				<Example
					:source="ProgrammaticDialogsSrc"
					filename="ProgrammaticDialogs.vue"
					description="Mount one stack and call useDialogs() from script to await confirmations, component forms, or schema-driven forms."
				>
					<ProgrammaticDialogs />
				</Example>
			</DocSection>

			<DocSection eyebrow="Demo" title="Nested dialogs">
				<Example
					:source="NestedSrc"
					filename="Nested.vue"
					description="Nest a second dialog inside the first — native top-layer stacking means no z-index gymnastics. Esc dismisses the topmost dialog; the one behind stays open."
				>
					<Nested />
				</Example>
			</DocSection>

			<DocSection eyebrow="Demo" title="Custom dialogs">
				<Example
					:source="CustomSrc"
					filename="Custom.vue"
					description="Replace the title and description block through the header slot while retaining the generated accessibility IDs."
				>
					<Custom />
				</Example>
			</DocSection>

			<DocSection eyebrow="Usage" title="Plain HTML">
				<p class="text-sm leading-relaxed text-muted-fg">
					Use the headless custom element when you want the same native dialog behaviour in plain HTML or another framework.
					The headless page includes copyable dialog examples with trigger, close, static, and programmatic controls.
				</p>
				<RouterLink
					to="/headless/dialog"
					class="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-fg transition hover:opacity-90"
				>
					View headless dialog
				</RouterLink>
			</DocSection>

			<DocSection eyebrow="Why &lt;dialog&gt;" title="Built on the platform">
				<div class="grid gap-3 sm:grid-cols-2">
					<div
						v-for="b in [
							{ t: 'Top layer', d: 'showModal() promotes the dialog above every stacking context — no overflow, transform or z-index can clip it.' },
							{ t: 'Native stacking', d: 'Open as many dialogs as you need; the browser stacks them and Esc dismisses the topmost.' },
							{ t: 'Scroll lock', d: 'Body scroll is locked automatically while a modal is open.' },
							{ t: '::backdrop', d: 'A pseudo-element you can style with CSS — blur, fade, animate, all native.' },
						]"
						:key="b.t"
						class="rounded-xl border border-border bg-secondary/40 p-4"
					>
						<p class="text-sm font-semibold tracking-tight text-canvas-fg">{{ b.t }}</p>
						<p class="mt-1 text-sm text-muted-fg">{{ b.d }}</p>
					</div>
				</div>
			</DocSection>

			<DocSection title="Reference">
				<ComponentProps :component="DomDialog" />
			</DocSection>

			<ComponentSlots :component="DomDialog" />
			<ComponentEvents :component="DomDialog" />
			<ComponentKeyboard :component="DomDialog" />
			<RelatedComponents />
		</DocPage>
	</DomStudioLayout>
</template>
