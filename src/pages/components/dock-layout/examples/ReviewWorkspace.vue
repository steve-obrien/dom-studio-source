<script setup>
import { computed, ref } from 'vue';
import { DomButton, DomDockLayout, DomTextareaInput, DomTextInput } from '../../../lib/vue';

const panels = {
	left: { title: 'Conversations', size: 228 },
	right: { title: 'Review notes', size: 236 },
	bottom: { title: 'Activity', size: 136, floatResizable: false },
};
const conversations = ['Design review', 'Component feedback', 'Launch checklist'];
const active = ref(conversations[0]);
const search = ref('');
const note = ref('');
const reviewed = ref(false);
const filtered = computed(() => conversations.filter(title => title.toLowerCase().includes(search.value.trim().toLowerCase())));
</script>

<template>
	<DomDockLayout :panels="panels" icon-controls class="h-[27rem] w-full rounded-xl border border-border">
		<template #left>
			<div class="space-y-3 p-3">
				<DomTextInput v-model="search" label="Search conversations" />
				<div class="grid gap-1">
					<DomButton
						v-for="title in filtered"
						:key="title"
						:variant="title === active ? 'secondary' : 'ghost'"
						size="sm"
						class="justify-start"
						@click="active = title; reviewed = false"
					>{{ title }}</DomButton>
				</div>
			</div>
		</template>

		<article class="space-y-4 p-5">
			<h3 class="text-lg font-semibold">{{ active }}</h3>
			<p class="text-sm text-muted-fg">Check that the workspace stays usable while you keep supporting panels open.</p>
			<DomButton size="sm" variant="secondary" @click="reviewed = !reviewed">
				{{ reviewed ? 'Reopen review' : 'Mark reviewed' }}
			</DomButton>
		</article>

		<template #right>
			<div class="p-3">
				<DomTextareaInput v-model="note" label="Draft note" />
			</div>
		</template>

		<template #bottom>
			<p class="p-3 text-sm text-muted-fg">{{ active }} · {{ reviewed ? 'Reviewed' : 'Awaiting review' }}</p>
		</template>
	</DomDockLayout>
</template>
