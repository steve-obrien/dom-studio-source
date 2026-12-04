<script setup>
import { onMounted, ref, watch } from 'vue';
import { DomButton, DomDockLayout, DomTextareaComposer } from '../../../lib/vue';

const storageKey = 'dom-studio-dock-chat-preview-v1';
const panels = { left: { title: 'AI chat', size: 320, minSize: 200, floatResizable: true } };
const layout = ref(null);
const draft = ref('');
const messages = ref([
	{ id: 1, role: 'assistant', text: 'I can help shape this preview. Resize this dock, float the chat, or move it to another edge while we talk.' },
]);
let nextMessageId = 2;

onMounted(loadLayout);
watch(layout, persistLayout, { deep: true });

/**
 * Restore this demo's last dock arrangement in the current browser.
 * @returns {void}
 */
function loadLayout() {
	try {
		const saved = window.localStorage.getItem(storageKey);
		if (saved) layout.value = JSON.parse(saved);
	} catch {
		layout.value = null;
	}
}

/**
 * Save only the layout; conversation content remains local to this demo session.
 * @param {object | null} value Dock state emitted by DomDockLayout.
 * @returns {void}
 */
function persistLayout(value) {
	if (typeof window === 'undefined' || !value) return;
	try {
		window.localStorage.setItem(storageKey, JSON.stringify(value));
	} catch {
		// A browser may disable storage; docking remains usable in memory.
	}
}

/**
 * Restore the starting left-chat arrangement and clear its saved layout.
 * @returns {void}
 */
function resetLayout() {
	try {
		window.localStorage.removeItem(storageKey);
	} catch {
		// A browser may disable storage; the in-memory reset still works.
	}
	layout.value = null;
}

/**
 * Append a local conversation turn so the layout can be exercised without AI credentials.
 * @param {string} text Submitted prompt.
 * @returns {void}
 */
function send(text) {
	const message = text.trim();
	if (!message) return;
	messages.value.push(
		{ id: nextMessageId++, role: 'you', text: message },
		{ id: nextMessageId++, role: 'assistant', text: 'The preview stays in place while this conversation moves. Your app can connect this panel to its own AI service and save the emitted layout alongside user preferences.' },
	);
	draft.value = '';
}
</script>

<template>
	<DomDockLayout
		v-model:layout="layout"
		:panels="panels"
		:min-workspace-width="240"
		class="h-[35rem] w-full rounded-xl border border-border"
	>
		<template #left>
			<div class="flex h-full min-h-0 flex-col">
				<div class="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
					<div v-for="message in messages" :key="message.id" class="flex" :class="message.role === 'you' ? 'justify-end' : 'justify-start'">
						<p class="max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-5" :class="message.role === 'you' ? 'bg-primary text-primary-fg' : 'bg-secondary text-canvas-fg'">{{ message.text }}</p>
						</div>
				</div>
				<div class="shrink-0 border-t border-border bg-canvas p-3">
					<DomTextareaComposer v-model="draft" placeholder="Ask about the preview…" aria-label="Message the demo assistant" @submit="send" />
					<p class="mt-2 text-center text-[11px] text-muted-fg">Local demo reply · No AI request</p>
				</div>
			</div>
		</template>

		<div class="flex h-full min-w-[240px] flex-col bg-secondary/20">
			<header class="flex min-h-10 shrink-0 items-center justify-between gap-3 border-b border-border bg-canvas px-4">
				<div class="flex min-w-0 items-center gap-2">
					<span class="size-2 shrink-0 rounded-full bg-success" />
					<h3 class="truncate text-sm font-semibold">Live preview</h3>
				</div>
				<DomButton size="xs" variant="ghost" @click="resetLayout">Reset layout</DomButton>
			</header>
			<div class="min-h-0 flex-1 overflow-auto p-4 md:p-7">
				<div class="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-canvas shadow-sm">
					<div class="flex items-center justify-between border-b border-border px-5 py-4">
						<span class="text-sm font-bold tracking-tight">Northstar</span>
						<span class="rounded-full bg-secondary px-2.5 py-1 text-[11px] text-muted-fg">Preview</span>
					</div>
					<div class="space-y-5 p-5 md:p-8">
						<div class="max-w-xl space-y-3">
							<p class="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace overview</p>
							<h4 class="text-2xl font-semibold leading-tight md:text-3xl">A clear view of what matters next.</h4>
							<p class="text-sm leading-6 text-muted-fg">Your projects, activity, and decisions in one calm place. The preview grows as the chat dock gets narrower.</p>
						</div>
						<div class="grid gap-3 sm:grid-cols-3">
							<div v-for="(metric, index) in ['Open projects', 'In review', 'Completed']" :key="metric" class="rounded-xl border border-border bg-secondary/30 p-4">
								<p class="text-xs text-muted-fg">{{ metric }}</p>
								<p class="mt-2 text-2xl font-semibold">{{ [12, 4, 28][index] }}</p>
							</div>
						</div>
						<div class="rounded-xl border border-border p-4">
							<div class="mb-4 flex items-center justify-between gap-2"><span class="text-sm font-semibold">Recent work</span><span class="text-xs text-muted-fg">Updated today</span></div>
							<div v-for="item in ['Homepage refresh', 'Customer interview notes', 'Release checklist']" :key="item" class="flex items-center justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0">
								<span class="truncate">{{ item }}</span><span class="shrink-0 text-xs text-muted-fg">View →</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</DomDockLayout>
</template>
