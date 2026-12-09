import {test,expect} from './coverage-fixture.mjs';
test.beforeEach(async({page})=>{await page.goto('/tests/browser/fixture.html');await expect(page.locator('body')).toHaveAttribute('data-ready','true');});
test('profile renders safe text, semantic rating and recoverable image fallback',async({page})=>{
 const profile=page.getByRole('article',{name:'<Profile>'});await expect(profile.getByRole('heading')).toHaveText('<Profile>');await expect(profile.getByRole('img',{name:'Verified'})).toBeVisible();
 await expect(profile.locator('.palm-ui-profile-card__placeholder')).toBeVisible();await expect(profile.locator('dd')).toHaveText('4.9');
 await page.evaluate(()=>window.api.card.update({imageSrc:'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221%22%20height%3D%221%22%3E%3C%2Fsvg%3E',imageAlt:'Portrait'}));
 await expect(profile.getByRole('img',{name:'Portrait'})).toBeVisible();await expect(profile.locator('.palm-ui-profile-card__placeholder')).toHaveCount(0);
});
test('keyboard save, silent external updates, preserved focus and cleanup',async({page})=>{
 const profile=page.getByRole('article'),save=profile.getByRole('button',{name:'Save'});
 await save.focus();await page.keyboard.press('Space');await expect(save).toHaveAttribute('aria-pressed','true');await expect(save).toBeFocused();
 await page.evaluate(()=>window.api.card.update({saved:false,name:'New profile'}));await expect(save).toHaveAttribute('aria-pressed','false');await expect(save).toBeFocused();
 await profile.getByRole('button',{name:'Contact'}).click();expect(await page.evaluate(()=>window.api.events)).toEqual([true,'contact']);
 await page.evaluate(()=>{window.api.card.destroy();window.api.card.destroy();});await expect(profile).toHaveCount(0);await expect(page.locator('#keep')).toHaveText('Keep');
});
