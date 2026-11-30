# Dock layout

Use `DomDockLayout` for workspaces with supporting panels that can dock or float in the same app. Import it from `@getdom/studio/vue` and give it a bounded height. The default slot is the workspace. Supply `#left`, `#right`, or `#bottom` for each dock you want.

```vue
<DomDockLayout class="h-[32rem]" :panels="{ left: { title: 'Conversations' } }">
	<template #left><ConversationList /></template>
	<ConversationView />
</DomDockLayout>
```

## Review workspace

Type a draft note, pop the panel out, then dock it again. Drag the floating panel by its title bar or use the resize control at the bottom corner. The workspace remains interactive while the panel floats.

<!-- example: ReviewWorkspace -->

## Sizing and state

Use `panels` to set `title`, initial `size`, and expanded `minSize` in pixels for each edge. Docked panels snap closed when dragged 32 pixels past their minimum. A user can pull the divider back or use Enter to restore the pane. On narrow containers, the workspace can scroll horizontally when the minimum widths exceed the available space.

The panel content stays mounted when it collapses, floats, or returns to its dock. Keep filters, selection, and drafts in the content or application as usual. Dock sizes and floating positions are kept for the lifetime of the layout.
