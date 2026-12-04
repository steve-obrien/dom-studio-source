import assert from 'node:assert/strict';
import test from 'node:test';
import { createDockLayout, dockPanelAt, floatDockPanel, raiseFloatingPanel, setDockSize, setFloatingBounds } from '../src/pages/components/dock-layout/dockLayoutState.js';

const ids = ['left', 'right', 'bottom'];
const sizes = {
	left: { size: 240, minSize: 160 },
	right: { size: 280, minSize: 180 },
	bottom: { size: 160, minSize: 100 },
};

/**
 * Verify that focus changes preserve the relative depth of other floating panels.
 * @returns {void}
 */
function testFloatingOrder() {
	let layout = createDockLayout(null, ids, sizes);
	layout = floatDockPanel(layout, 'left');
	layout = floatDockPanel(layout, 'right');
	layout = floatDockPanel(layout, 'bottom');
	assert.deepEqual(layout.floatingOrder, ['left', 'right', 'bottom']);
	layout = raiseFloatingPanel(layout, 'left');
	assert.deepEqual(layout.floatingOrder, ['right', 'bottom', 'left']);
	assert.equal(raiseFloatingPanel(layout, 'left'), layout);
}

/**
 * Verify that dropping onto an occupied edge relocates its occupant into the vacancy.
 * @returns {void}
 */
function testOccupiedDockMove() {
	let layout = createDockLayout(null, ids, sizes);
	layout = floatDockPanel(layout, 'left');
	layout = setFloatingBounds(layout, 'left', { x: 0.4, y: 0.6, width: 420, height: 300 });
	layout = dockPanelAt(layout, 'left', 'right', sizes);
	assert.deepEqual(Object.fromEntries(Object.entries(layout.panels).map(([id, panel]) => [id, panel.dock])), {
		left: 'right', right: 'left', bottom: 'bottom',
	});
	assert.equal(layout.panels.left.floating, false);
	assert.deepEqual(layout.panels.left.bounds, { x: 0.4, y: 0.6, width: 420, height: 300 });
	assert.deepEqual(layout.floatingOrder, []);
}

/**
 * Verify that saved state is bounded and keeps only mounted panel IDs.
 * @returns {void}
 */
function testRestore() {
	const saved = {
		panels: {
			left: { dock: 'right', floating: true, bounds: { x: -2, y: 4, width: -1, height: 275 } },
			right: { dock: 'right', floating: false },
			bottom: { dock: 'right', floating: false },
		},
		sizes: { left: 0, right: 315, bottom: -8 },
		floatingOrder: ['unknown', 'left', 'left'],
	};
	const layout = createDockLayout(saved, ids, sizes);
	assert.deepEqual(layout.panels.left.bounds, { x: 0, y: 1, width: null, height: 275 });
	assert.deepEqual(layout.floatingOrder, ['left']);
	assert.notEqual(layout.panels.right.dock, layout.panels.bottom.dock);
	assert.equal(layout.sizes.left, 0);
	assert.equal(layout.sizes.bottom, 160);
}

/**
 * Verify that a collapsed target opens when a floating panel docks there.
 * @returns {void}
 */
function testCollapsedTarget() {
	let layout = createDockLayout(null, ['left'], sizes);
	layout = setDockSize(layout, 'bottom', 0);
	layout = floatDockPanel(layout, 'left');
	layout = dockPanelAt(layout, 'left', 'bottom', sizes);
	assert.equal(layout.sizes.bottom, 240);
	assert.equal(layout.panels.left.dock, 'bottom');
	assert.equal(layout.panels.left.floating, false);
}

/**
 * Verify that a panel's saved dock size reflects its minimum after moving edges.
 * @returns {void}
 */
function testMinimumAfterMove() {
	let layout = createDockLayout(null, ['left'], { left: { size: 320, minSize: 200 } });
	layout = floatDockPanel(layout, 'left');
	layout = dockPanelAt(layout, 'left', 'bottom', { left: { size: 320, minSize: 200 } });
	assert.equal(layout.sizes.bottom, 320);
	assert.equal(createDockLayout(layout, ['left'], { left: { size: 320, minSize: 200 } }).sizes.bottom, 320);
}

test('floating focus keeps a stable back-to-front order', testFloatingOrder);
test('occupied dock moves keep every panel mounted in a unique dock', testOccupiedDockMove);
test('saved layouts normalize invalid bounds and dock collisions', testRestore);
test('docking into a collapsed edge restores an expanded size', testCollapsedTarget);
test('a relocated panel saves a usable destination size', testMinimumAfterMove);
