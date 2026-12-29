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

for (const input of ['pointer', 'Space', 'Enter']) {
  test('ProfileCard respects canceled actions from ' + input, async ({ page }) => {
    const save = page.getByRole('button', { name: 'Save' })
    const contact = page.getByRole('button', { name: 'Contact' })
    const activate = button => input === 'pointer' ? button.click() : button.press(input)
    const state = () => page.evaluate(() => [api.card.saved, api.events])
    for (const button of [contact, save]) {
      await button.evaluate(el => {
        window.canceled = false
        el.closest('article').addEventListener('click', event => {
          event.preventDefault()
          window.canceled = event.isTrusted && event.defaultPrevented
        }, { capture: true, once: true })
      })
      await activate(button)
      expect(await page.evaluate(() => window.canceled)).toBe(true)
      expect.soft(await state()).toEqual([false, []])
      await expect.soft(save).toHaveAttribute('aria-pressed', 'false', { timeout: 500 })
    }
    await activate(save)
    await activate(contact)
    expect(await state()).toEqual([true, [true, 'contact']])
    await expect(save).toHaveAttribute('aria-pressed', 'true')
  })
}

for (const mode of ['document', 'open', 'closed']) {
  for (const collision of [false, true]) {
    test('ProfileCard owns its heading in ' + mode + ' with collision=' + collision, async ({ page, browserName }) => {
      await page.evaluate(({ mode, collision }) => {
        api.card.destroy()
        const holder = document.createElement('section')
        document.body.append(holder)
        const tree = mode === 'document' ? document : holder.attachShadow({ mode })
        const parent = tree === document ? holder : tree
        const sibling = document.createElement('h2')
        sibling.textContent = 'Other heading'
        // The fixture's original card consumed ID 1.
        if (collision) sibling.id = 'palm-profile-card-2'
        const host = document.createElement('div')
        parent.append(sibling, host)
        const card = api.mountProfileCard(host, { name: 'First profile' })
        window.mounted = { tree, sibling, card, heading: host.querySelector('h2') }
      }, { mode, collision })
      const session = browserName === 'chromium' ? await page.context().newCDPSession(page) : null
      for (const name of ['First profile', 'Updated profile']) {
        const result = await page.evaluate(name => {
          const { card, tree, sibling, heading } = mounted
          if (name === 'Updated profile') card.update({ name })
          const id = card.element.getAttribute('aria-labelledby')
          return [tree.getElementById(id) === heading, heading.textContent, tree.querySelectorAll('#' + id).length, sibling.textContent]
        }, name)
        expect(result).toEqual([true, name, 1, 'Other heading'])
        if (session) {
          const { nodes } = await session.send('Accessibility.getFullAXTree')
          expect(nodes.filter(n => n.role?.value === 'article').map(n => n.name?.value)).toEqual([name])
        }
      }
      await session?.detach()
      expect(await page.evaluate(() => { mounted.card.destroy(); return mounted.sibling.isConnected })).toBe(true)
    })
  }
}

for (const dir of ['ltr', 'rtl']) {
  test('ProfileCard contains enlarged localized content and usable actions ' + dir, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 850 })
    const profile = page.locator('.palm-ui-profile-card')
    const contact = profile.getByRole('button', { name: 'Persönliche Nachricht senden' })
    const save = profile.getByRole('button', { name: 'Save' })
    await profile.evaluate((article, dir) => {
      const host = article.parentElement
      host.classList.add('palm-ui')
      host.dir = dir
      host.style.width = '180px'
      document.documentElement.style.fontSize = '32px'
      const options = {
        name: 'Alex Morgan', description: 'Technische Dokumentation und Veröffentlichungen',
        contactLabel: 'Persönliche Nachricht senden',
        stats: [{ label: 'Bewertungen', value: '4.9', kind: 'rating' }, { label: 'Veröffentlichungen', value: '1234' }],
      }
      api.card.update(options)
    }, dir)
    await expect(contact).toBeVisible()
    const contained = () => profile.evaluate(article => {
      const card = article.getBoundingClientRect()
      const inside = r => r.left >= card.left - 1 && r.right <= card.right + 1
      const range = document.createRange()
      return card.width <= 181 && [...article.querySelectorAll('h2, p, dt, dd, button')].every(el => {
        range.selectNodeContents(el)
        return inside(el.getBoundingClientRect()) && [...range.getClientRects()].every(inside)
      })
    })
    expect(await contained()).toBe(true)
    await contact.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(save).toBeFocused()
    await page.keyboard.press('Space')
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await page.evaluate(() => { api.card.update({ contactLabel: 'Contact', description: '', verified: false }) })
    await expect(profile.getByRole('button', { name: 'Contact' })).toBeVisible()
    expect(await contained()).toBe(true)
    await expect(save).toBeFocused()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => api.events)).toEqual(['contact', true])
  })
}
