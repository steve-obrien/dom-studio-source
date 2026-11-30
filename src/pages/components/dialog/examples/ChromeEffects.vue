<script setup>
import { ref } from 'vue';
import { DomButton, DomDialog, DomIconButton } from '@getdom/studio/vue';

const active = ref('');
const treatments = [
	{ id: 'frosted', number: '01', name: 'Frosted glass', detail: 'Translucent surface. Soft refraction. A gentle lift.', effect: 'Glass + lift', icon: '◈' },
	{ id: 'aurora', number: '02', name: 'Aurora glow', detail: 'A luminous rim, coloured shadows, and a soft-focus reveal.', effect: 'Glow + focus', icon: '✳' },
	{ id: 'cinema', number: '03', name: 'After hours', detail: 'A dark floating panel with a vignette and a little perspective.', effect: 'Depth + tilt', icon: '◐', theme: 'dark' },
];

/**
 * Synchronize a study's controlled dialog with the single active treatment.
 * Only the dialog being dismissed may clear the current selection.
 *
 * @param {string} id Treatment identifier.
 * @param {boolean} open Whether that dialog is open.
 * @returns {void}
 */
function updateOpen(id, open) {
	if (open) active.value = id;
	else if (active.value === id) active.value = '';
}
</script>

<template>
	<div class="grid w-full gap-4 lg:grid-cols-3">
		<div
			v-for="treatment in treatments"
			:key="treatment.id"
			class="overflow-hidden rounded-2xl border border-border bg-canvas"
		>
			<div class="relative isolate grid h-44 place-items-center overflow-hidden bg-secondary/50 p-6">
				<div class="absolute -left-8 top-2 -z-10 size-32 rounded-full bg-[var(--chart-4)]/25 blur-xl" aria-hidden="true"></div>
				<div class="absolute -bottom-8 right-0 -z-10 size-32 rounded-full bg-[var(--chart-2)]/20 blur-xl" aria-hidden="true"></div>
				<div
					:class="treatment.id"
					:data-theme="treatment.theme"
					class="w-full max-w-48"
					aria-hidden="true"
				>
					<div class="skin-overlay rounded-[var(--dom-dialog-radius)] p-4">
						<div class="flex items-center justify-between"><span class="text-lg">{{ treatment.icon }}</span><span class="text-xs text-muted-fg">×</span></div>
						<div class="mt-3 h-1.5 w-3/4 rounded-full bg-canvas-fg/65"></div>
						<div class="mt-2 h-1 w-full rounded-full bg-canvas-fg/15"></div>
						<div class="mt-1.5 h-1 w-2/3 rounded-full bg-canvas-fg/15"></div>
						<div class="ml-auto mt-4 h-4 w-12 rounded-full bg-canvas-fg/80"></div>
					</div>
				</div>
			</div>
			<div class="border-t border-border p-4">
				<p class="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-fg">{{ treatment.number }} / {{ treatment.effect }}</p>
				<h3 class="mt-2 text-base font-semibold tracking-tight text-canvas-fg">{{ treatment.name }}</h3>
				<p class="mt-1 min-h-14 text-xs leading-relaxed text-muted-fg">{{ treatment.detail }}</p>
				<DomButton class="mt-3 w-full" variant="secondary" size="sm" @click="active = treatment.id">Try {{ treatment.name }} <span aria-hidden="true">↗</span></DomButton>
			</div>
		</div>
	</div>

	<DomDialog
		v-for="treatment in treatments"
		:key="treatment.id"
		:model-value="active === treatment.id"
		:class="treatment.id"
		:data-theme="treatment.theme"
		title="A little more atmosphere."
		description="Same dialog. A different feeling. Surface, light, and motion do the talking."
		width="30rem"
		@update:model-value="updateOpen(treatment.id, $event)"
	>
		<template #header="{ title, description, titleId, descriptionId }">
			<div class="flex items-center justify-between gap-4">
				<p class="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-fg">Chrome study / {{ treatment.number }}</p>
				<DomIconButton label="Close chrome preview" variant="ghost" size="sm" icon="M6 6l12 12M18 6 6 18" @click="active = ''" />
			</div>
			<div class="pb-1 pt-5">
				<span class="grid size-14 place-items-center rounded-2xl border border-border bg-canvas-fg/5 text-3xl text-canvas-fg" aria-hidden="true">{{ treatment.icon }}</span>
				<p class="mt-6 text-xs font-medium text-muted-fg">{{ treatment.name }}</p>
				<h2 :id="titleId" class="mt-2 max-w-72 text-3xl font-semibold leading-tight tracking-tight text-canvas-fg">{{ title }}</h2>
				<p :id="descriptionId" class="mt-3 max-w-80 text-sm leading-relaxed text-muted-fg">{{ description }}</p>
			</div>
		</template>
		<div class="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas-fg/3 px-4 py-3 text-xs">
			<span class="text-muted-fg">The treatment</span>
			<span class="font-medium text-canvas-fg">{{ treatment.effect }}</span>
		</div>
		<template #footer>
			<div class="flex w-full items-center justify-between gap-3 border-t border-border pt-4">
				<span class="text-[11px] text-muted-fg">Escape or click outside to close</span>
				<DomButton size="sm" @click="active = ''">Lovely <span aria-hidden="true">↗</span></DomButton>
			</div>
		</template>
	</DomDialog>
</template>

<style scoped>
/* Surface tokens style the actual panel; dialog tokens style the native
 * backdrop and entry/exit transition. No overlay or focus behaviour is rebuilt. */
.frosted,
.aurora {
	--chrome-scrim: light-dark(var(--canvas-fg), var(--canvas));
}

.frosted {
	--dom-dialog-radius: 1.5rem;
	--skin-overlay-bg: color-mix(in oklch, var(--canvas) 76%, transparent);
	--skin-overlay-bg-image: linear-gradient(135deg, color-mix(in oklch, var(--canvas) 60%, transparent), transparent 65%);
	--skin-overlay-border: color-mix(in oklch, var(--canvas-fg) 12%, transparent);
	--skin-overlay-backdrop: blur(32px) saturate(1.5);
	--skin-overlay-shadow: 0 1px 0 color-mix(in oklch, var(--canvas) 80%, transparent) inset, var(--shadow-2xl);
	--dom-dialog-backdrop-background: color-mix(in oklch, var(--chrome-scrim) 20%, transparent);
	--dom-dialog-backdrop-filter: blur(8px) saturate(0.85);
	--dom-dialog-from-transform: translateY(28px) scale(0.94);
	--dom-dialog-from-filter: blur(2px);
	--dom-dialog-duration: 420ms;
	--dom-dialog-easing: cubic-bezier(0.16, 1, 0.3, 1);
	--dom-dialog-backdrop-duration: 300ms;
}

.aurora {
	--dom-dialog-radius: 1.5rem;
	--skin-overlay-bg: var(--canvas);
	--skin-overlay-bg-image: radial-gradient(ellipse at 0% 0%, color-mix(in oklch, var(--chart-4) 16%, transparent), transparent 60%), radial-gradient(ellipse at 100% 100%, color-mix(in oklch, var(--chart-2) 12%, transparent), transparent 60%);
	--skin-overlay-border: color-mix(in oklch, var(--chart-4) 40%, var(--border));
	--skin-overlay-shadow: 0 0 0 1px color-mix(in oklch, var(--canvas) 65%, transparent) inset, 0 0 60px -12px color-mix(in oklch, var(--chart-4) 45%, transparent), 0 28px 70px -24px color-mix(in oklch, var(--chart-2) 40%, transparent), var(--shadow-2xl);
	--dom-dialog-backdrop-background: radial-gradient(ellipse at 50% 45%, color-mix(in oklch, var(--chart-4) 22%, transparent), transparent 65%), color-mix(in oklch, var(--chrome-scrim) 40%, transparent);
	--dom-dialog-backdrop-filter: blur(10px) saturate(0.7);
	--dom-dialog-from-transform: translateY(12px) scale(0.9);
	--dom-dialog-from-filter: blur(10px);
	--dom-dialog-duration: 480ms;
	--dom-dialog-easing: cubic-bezier(0.16, 1, 0.3, 1);
	--dom-dialog-backdrop-duration: 360ms;
}

.cinema {
	--dom-dialog-radius: 1.75rem;
	--skin-overlay-bg: color-mix(in oklch, var(--canvas) 95%, transparent);
	--skin-overlay-bg-image: linear-gradient(160deg, color-mix(in oklch, var(--canvas-fg) 7%, transparent), transparent 45%);
	--skin-overlay-border: color-mix(in oklch, var(--canvas-fg) 18%, transparent);
	--skin-overlay-shadow: 0 1px 0 color-mix(in oklch, var(--canvas-fg) 14%, transparent) inset, 0 48px 100px -30px var(--canvas), 0 0 0 6px color-mix(in oklch, var(--canvas-fg) 3%, transparent);
	--dom-dialog-backdrop-background: radial-gradient(ellipse at 50% 45%, color-mix(in oklch, var(--canvas) 50%, transparent), color-mix(in oklch, var(--canvas) 85%, transparent));
	--dom-dialog-backdrop-filter: blur(10px) saturate(0.4);
	--dom-dialog-from-transform: perspective(1000px) translateY(36px) rotateX(10deg) scale(0.94);
	--dom-dialog-from-filter: blur(6px);
	--dom-dialog-duration: 520ms;
	--dom-dialog-easing: cubic-bezier(0.16, 1, 0.3, 1);
	--dom-dialog-backdrop-duration: 400ms;
}
</style>
