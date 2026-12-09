import {test,expect} from './coverage-fixture.mjs';
test.beforeEach(async({page})=>{await page.goto('/tests/browser/fixture.html');await expect(page.locator('body')).toHaveAttribute('data-ready','true');});
test('profile renders safe text, semantic rating and recoverable image fallback',async({page})=>{
 const profile=page.getByRole('article',{name:'<Profile>'});await expect(profile.getByRole('heading')).toHaveText('<Profile>');await expect(profile.getByRole('img',{name:'Verified'})).toBeVisible();
 await expect(profile.locator('.palm-ui-profile-card__placeholder')).toBeVisible();await expect(profile.locator('dd')).toHaveText('4.9');
 await page.evaluate(()=>window.api.card.update({imageSrc:'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221%22%20height%3D%221%22%3E%3C%2Fsvg%3E',imageAlt:'Portrait'}));
 const image=profile.getByRole('img',{name:'Portrait'});
 await expect(image).toBeVisible();
 expect(await image.evaluate(async el=>{await el.decode();return [el.complete,el.naturalWidth,el.naturalHeight]})).toEqual([true,1,1]);
 await expect(profile.locator('.palm-ui-profile-card__placeholder')).toHaveCount(0);
 await expect(profile).toHaveAttribute('aria-labelledby',await profile.getByRole('heading').getAttribute('id'));
 await expect(profile.locator('dt')).toHaveText('Rating');
 await expect(profile.locator('dd')).toHaveText('4.9');
});
test('keyboard save, silent external updates, preserved focus and cleanup',async({page})=>{
 const profile=page.getByRole('article'),save=profile.getByRole('button',{name:'Save'});
 const original=await save.elementHandle(),contact=await profile.getByRole('button',{name:'Contact'}).elementHandle();
 try{
  await save.focus();await page.keyboard.press('Space');await expect(save).toHaveAttribute('aria-pressed','true');await expect(save).toBeFocused();
  expect(await page.evaluate(()=>({saved:window.api.card.saved,events:window.api.events}))).toEqual({saved:true,events:[true]});
  await page.evaluate(()=>window.api.card.update({saved:false,name:'New profile'}));
  await expect(profile).toHaveAccessibleName('New profile');await expect(save).toHaveAttribute('aria-pressed','false');await expect(save).toBeFocused();
  expect(await save.evaluate((node,initial)=>node===initial,original)).toBe(true);
  expect(await page.evaluate(()=>({saved:window.api.card.saved,events:window.api.events}))).toEqual({saved:false,events:[true]});
  await profile.getByRole('button',{name:'Contact'}).click();expect(await page.evaluate(()=>window.api.events)).toEqual([true,'contact']);
  await page.evaluate(()=>{window.api.card.destroy();window.api.card.destroy();});await expect(profile).toHaveCount(0);await expect(page.locator('#keep')).toHaveText('Keep');
  expect(await original.evaluate(node=>node.isConnected)).toBe(false);expect(await contact.evaluate(node=>node.isConnected)).toBe(false);
  await original.evaluate(node=>node.click());await contact.evaluate(node=>node.click());
  expect(await page.evaluate(()=>({saved:window.api.card.saved,events:window.api.events}))).toEqual({saved:false,events:[true,'contact']});
 }finally{await original.dispose();await contact.dispose();}
});

test('image replacement ignores retired failures, while current failures and blank sources use fallback',async({page})=>{
 const result=await page.evaluate(async()=>{
  const {card}=window.api,root=card.element;
  const svg=(width,height)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"/>');
  card.update({imageSrc:svg(2,3),imageAlt:'First'});
  const first=root.querySelector('.palm-ui-profile-card__media img');await first.decode();
  card.update({imageSrc:svg(4,5),imageAlt:'Second'});
  const second=root.querySelector('.palm-ui-profile-card__media img');await second.decode();
  first.dispatchEvent(new Event('error'));
  const current={retained:root.querySelector('.palm-ui-profile-card__media img')===second,dimensions:[second.naturalWidth,second.naturalHeight],alt:second.alt,firstDetached:!first.isConnected};
  card.update({imageAlt:'Renamed'});
  const renamed=root.querySelector('.palm-ui-profile-card__media img')===second&&second.alt==='Renamed';
  card.update({imageSrc:'data:image/png;base64,invalid'});
  const broken=root.querySelector('.palm-ui-profile-card__media img');
  if(broken){try{await broken.decode();}catch{}}
  return {current,renamed};
 });
 expect(result).toEqual({current:{retained:true,dimensions:[4,5],alt:'Second',firstDetached:true},renamed:true});
 const media=page.locator('.palm-ui-profile-card__media');
 await expect(media.locator('img')).toHaveCount(0);
 await expect(media.locator('.palm-ui-profile-card__placeholder')).toBeVisible();
 await page.evaluate(()=>window.api.card.update({imageSrc:'   '}));
 await expect(media.locator('img')).toHaveCount(0);
 await expect(media.locator('.palm-ui-profile-card__placeholder')).toBeVisible();
});
