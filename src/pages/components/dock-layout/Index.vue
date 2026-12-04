<script setup>
import DomStudioLayout from '../../_layout/DomStudioLayout.vue';
import DocPage from '../../_layout/DocPage.vue';
import DocSection from '../../_layout/DocSection.vue';
import ComponentGuide from '../../_layout/docs/ComponentGuide.vue';
import ComponentKeyboard from '../../_layout/docs/ComponentKeyboard.vue';
import ComponentProps from '../../_layout/docs/ComponentProps.vue';
import ComponentSlots from '../../_layout/docs/ComponentSlots.vue';
import DomDockLayout from './DomDockLayout.vue';
import guide from './DomDockLayout.md?guide';
import ChatPreviewWorkspace from './examples/ChatPreviewWorkspace.vue';
import chatPreviewSource from './examples/ChatPreviewWorkspace.vue?raw';
import ReviewWorkspace from './examples/ReviewWorkspace.vue';
import reviewSource from './examples/ReviewWorkspace.vue?raw';

const doc = DomDockLayout.__doc;
const examples = {
	ChatPreviewWorkspace: { component: ChatPreviewWorkspace, source: chatPreviewSource },
	ReviewWorkspace: { component: ReviewWorkspace, source: reviewSource },
};
</script>

<template>
	<DomStudioLayout>
		<DocPage :name="doc.name" :tagline="doc.description" :tag="doc.tag">
			<ComponentGuide :guide="guide" :examples="examples" />

			<DocSection title="Reference">
				<ComponentProps :component="DomDockLayout" />
				<ComponentSlots :component="DomDockLayout" />
				<ComponentKeyboard :component="DomDockLayout" />
			</DocSection>
		</DocPage>
	</DomStudioLayout>
</template>
