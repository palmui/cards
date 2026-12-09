import {test,expect} from './coverage-fixture.mjs'
test.beforeEach(async({page})=>{
  await page.goto('/tests/browser/avatar.html')
  await expect(page.locator('body')).toHaveAttribute('data-ready','true')
})
test('avatar fallback survives failure and retries a changed source',async({page})=>{
  const avatar=page.getByRole('img',{name:'<Ada Lovelace>'})
  await expect(avatar.locator('.palm-ui-avatar__fallback')).toBeVisible()
  await expect(avatar.locator('img')).toHaveCount(0)
  await page.evaluate(()=>window.api.avatar.update({src:'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221%22%20height%3D%221%22%2F%3E'}))
  await expect(avatar.locator('img[data-loaded]')).toBeVisible()
  await expect(avatar.locator('.palm-ui-avatar__fallback')).toHaveCount(0)
  await page.evaluate(()=>window.api.avatar.update({src:'',fallback:'<safe>'}))
  await expect(avatar.locator('.palm-ui-avatar__fallback')).toHaveText('<safe>')
  await page.evaluate(()=>window.api.avatar.destroy())
  await expect(avatar).toHaveCount(0)
  await expect(page.locator('#keep')).toHaveText('Keep')
})
test('group reorders keyed nodes, names overflow and cleans up idempotently',async({page})=>{
  const group=page.getByRole('list')
  await expect(group.getByRole('img',{name:'1 more. Katherine Johnson'})).toHaveText('+1')
  const stable=await group.getByRole('img',{name:'Grace Hopper'}).elementHandle()
  await page.evaluate(()=>{const {group,items}=window.api;group.update({items:[items[1],items[0],items[2]],max:3})})
  await expect(group.getByRole('img')).toHaveCount(3)
  expect(await stable.evaluate(el=>el===document.querySelector('.palm-ui-avatar-group__item:nth-child(2) .palm-ui-avatar'))).toBe(true)
  await page.evaluate(()=>window.api.group.update({items:[]}))
  await expect(group).toHaveCount(0)
  await page.evaluate(()=>window.api.group.update({items:window.api.items,max:0}))
  await expect(group.getByRole('img')).toHaveCount(1)
  await expect(group.getByRole('img')).toHaveText('+3')
  await page.evaluate(()=>{window.api.group.destroy();window.api.group.destroy()})
  await expect(group).toHaveCount(0)
  await expect(page.locator('#keep')).toHaveText('Keep')
})

test('overflow label cannot reattach a destroyed avatar group or overwrite a newer update',async({page})=>{
  const group=page.getByRole('list')
  await page.evaluate(()=>{
    const {group}=window.api
    group.update({max:1,moreLabel:()=>{group.update({max:3});return 'Obsolete'}})
  })
  await expect(group.getByRole('img')).toHaveCount(3)
  await expect(group).not.toContainText('Obsolete')
  await page.evaluate(()=>{
    const {group}=window.api
    group.update({max:1,moreLabel:()=>{group.destroy();return 'Obsolete'}})
  })
  await expect(group).toHaveCount(0)
  await expect(page.locator('#keep')).toHaveText('Keep')
})
