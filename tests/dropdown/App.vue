<script setup>
import { ref } from 'vue';
import DomDropdown from '../../src/pages/components/dropdown/DomDropdown.vue';
import DomMenu from '../../src/pages/components/menu/DomMenu.vue';

const selected = ref('');
const items = Array.from({ length: 30 }, (_, i) => ({ label: 'Option ' + i, value: String(i) }));
const nested = [{ label: 'Share', value: 'share', children: [{ label: 'Email', value: 'email' }] }];
</script>

<template>
	<main class="flex gap-2 p-6 pt-32">
		<DomDropdown label="Options" :offset="8" :items="items" @select="selected = $event" />
		<DomDropdown label="Actions" :auto-focus-panel="false">
			<template #panel="{ close }">
				<DomMenu :items="nested" :skin="false" @select="selected = $event.value; close()" />
			</template>
		</DomDropdown>
		<output>{{ selected }}</output>
	</main>
</template>
