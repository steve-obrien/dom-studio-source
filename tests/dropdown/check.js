/**
 * Run with playwright-cli run-code --filename tests/dropdown/check.js on the
 * repository Vite server at /tests/dropdown/. Repeat in a touch context.
 */
async (page) => {
	await page.addInitScript(() => {
		const observer = new MutationObserver(() => {
			const trigger = document.querySelector('dom-dropdown button');
			if (!trigger) return;
			observer.disconnect();
			if (trigger.hasAttribute('aria-controls') && customElements.get('dom-menu')) performance.mark('dropdown-ready');
		});
		observer.observe(document, { childList: true, subtree: true });
	});
	await page.reload();
	const options = page.getByRole('button', { name: 'Options' });
	const panel = page.locator('[popover]:popover-open').filter({ hasText: 'Option 29' });
	const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
	await options.waitFor();
	if (!await page.evaluate(() => performance.getEntriesByName('dropdown-ready').length)) throw Error('Late registration');
	for (const reducedMotion of ['no-preference', 'reduce']) {
		await page.emulateMedia({ reducedMotion });
		if (touch) await options.tap();
		else await options.press('Enter');
		const state = await panel.evaluate(el => {
			const style = getComputedStyle(el);
			return { motion: style.animationName, delay: style.animationDelay, opacity: Number(style.opacity), scrolls: el.scrollHeight > el.clientHeight };
		});
		if (reducedMotion === 'reduce' && state.motion !== 'none') throw Error('Reduced motion ignored');
		if (touch && reducedMotion === 'no-preference' && (state.motion === 'none' || state.delay !== '0s' || !state.opacity)) throw Error('Missing or delayed touch animation');
		if (!state.scrolls) throw Error('Tall panel must scroll');
		const button = await options.boundingBox();
		const box = await panel.boundingBox();
		if (box.y < button.y + button.height + 7 || box.y + box.height > page.viewportSize().height) throw Error('Panel overlaps the button or leaves the viewport');
		await panel.getByText('Option 29', { exact: true }).click();
		await panel.waitFor({ state: 'hidden' });
		if (await page.locator('output').innerText() !== '29') throw Error('Last item is unreachable');
	}
	await page.getByRole('button', { name: 'Actions' }).press('Enter');
	await page.getByRole('menuitem', { name: 'Share' }).and(page.locator(':focus')).waitFor();
	await page.keyboard.press('ArrowRight');
	await page.getByRole('menuitem', { name: 'Email' }).click();
	if (await page.locator('output').innerText() !== 'email') throw Error('Nested action is unreachable');
}
