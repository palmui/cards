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
  const image=avatar.locator('img[data-loaded]')
  await expect(image).toBeVisible()
  expect(await image.evaluate(async el=>{await el.decode();return [el.complete,el.naturalWidth,el.naturalHeight,el.alt]})).toEqual([true,1,1,''])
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
  const original=await group.evaluateHandle(el=>new Map([...el.querySelectorAll('.palm-ui-avatar')].filter(node=>!node.classList.contains('palm-ui-avatar-group__overflow')).map(node=>[node.getAttribute('aria-label'),node])))
  try{
   await page.evaluate(()=>{const {group,items}=window.api;group.update({items:[items[1],items[0],items[2]],max:3})})
   await expect(group.getByRole('img')).toHaveCount(3)
   expect(await group.evaluate((el,initial)=>{
    const nodes=[...el.querySelectorAll('.palm-ui-avatar')]
    return {names:nodes.map(node=>node.getAttribute('aria-label')),retained:nodes.filter(node=>initial.has(node.getAttribute('aria-label'))).map(node=>node===initial.get(node.getAttribute('aria-label')))}
   },original)).toEqual({names:['Alan Turing','Grace Hopper','Katherine Johnson'],retained:[true,true]})
  }finally{await original.dispose()}
  await page.evaluate(()=>window.api.group.update({items:[]}))
  await expect(group).toHaveCount(0)
  await page.evaluate(()=>window.api.group.update({items:window.api.items,max:0}))
  await expect(group.getByRole('img')).toHaveCount(1)
  await expect(group.getByRole('img',{name:'3 more. Grace Hopper, Alan Turing, Katherine Johnson'})).toHaveText('+3')
  await page.evaluate(()=>{window.api.group.destroy();window.api.group.destroy()})
  await expect(group).toHaveCount(0)
  await expect(page.locator('#keep')).toHaveText('Keep')
})

test('overflow label cannot reattach a destroyed avatar group or overwrite a newer update',async({page})=>{
  const group=page.getByRole('list')
  await page.evaluate(()=>{
    const {group}=window.api
    window.api.entered=[]
    group.update({max:1,moreLabel:count=>{window.api.entered.push(['replace',count]);group.update({max:3});return 'Obsolete'}})
  })
  await expect(group.getByRole('img')).toHaveCount(3)
  await expect(group).not.toContainText('Obsolete')
  expect(await page.evaluate(()=>window.api.entered)).toEqual([['replace',2]])
  await page.evaluate(()=>{
    const {group}=window.api
    group.update({max:1,moreLabel:count=>{window.api.entered.push(['destroy',count]);group.destroy();return 'Obsolete'}})
  })
  await expect(group).toHaveCount(0)
  expect(await page.evaluate(()=>window.api.entered)).toEqual([['replace',2],['destroy',2]])
  await expect(page.locator('#keep')).toHaveText('Keep')
})

test('avatar ignores retained image events from an obsolete source and tears down its actual nodes',async({page})=>{
 const result=await page.evaluate(async()=>{
  const {avatar}=window.api,root=avatar.element
  const svg=(width,height)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"/>')
  avatar.update({src:svg(2,3)})
  const first=root.querySelector('img')
  await first.decode()
  avatar.update({src:svg(4,5)})
  const second=root.querySelector('img')
  await second.decode()
  // The retired image is still referenced by this consumer. Its events may
  // not change the active photo or cause fallback to be displayed.
  first.dispatchEvent(new Event('load'))
  first.dispatchEvent(new Event('error'))
  const active={distinct:first!==second,firstDetached:!first.isConnected,sameImage:root.querySelector('img')===second,
   dimensions:[second.naturalWidth,second.naturalHeight],imageCount:root.querySelectorAll('img').length}
  avatar.destroy();avatar.destroy()
  second.dispatchEvent(new Event('error'))
  second.dispatchEvent(new Event('load'))
  return {active,detached:!root.isConnected&&!second.isConnected,keep:document.getElementById('keep').textContent}
 })
 expect(result).toEqual({active:{distinct:true,firstDetached:true,sameImage:true,dimensions:[4,5],imageCount:1},detached:true,keep:'Keep'})
})
test('duplicate hidden IDs do not change the current group or invoke overflow rendering',async({page})=>{
 const result=await page.evaluate(()=>{
  const {group,items}=window.api,root=group.element,markup=root.outerHTML,nodes=[...root.children]
  let calls=0,error
  try{group.update({items:[...items,{...items[0]}],max:1,label:'Rejected',moreLabel:()=>{calls++;return 'Rejected'}})}catch(cause){error=cause.message}
  return {error,calls,unchanged:root.outerHTML===markup,retained:root.children.length===nodes.length&&nodes.every((node,i)=>root.children[i]===node)}
 })
 expect(result).toEqual({error:'Duplicate avatar id: 1',calls:0,unchanged:true,retained:true})
 await page.evaluate(()=>window.api.group.update({max:3}))
 await expect(page.getByRole('list').getByRole('img')).toHaveCount(3)
})

for (const dir of ['ltr', 'rtl']) {
  test('a narrow stack retains wide initials, labels and overflow in ' + dir, async ({ page }) => {
    await page.evaluate(dir => {
      document.getElementById('host').dir = dir
      const names = ['William Wilson', 'Alice Brown', 'Carol Jones', ...Array(8).fill('Another person')]
      api.group.update({ items: names.map((name, id) => ({ id, name })), max: 3, size: 'sm', layout: 'stack' })
    }, dir)
    const group = page.locator('.palm-ui-avatar-group')
    const avatars = group.getByRole('img')
    await expect(avatars).toHaveCount(4)
    for (const [index, name] of ['William Wilson', 'Alice Brown', 'Carol Jones'].entries()) {
      await expect(avatars.nth(index)).toHaveAccessibleName(name)
    }
    await expect(avatars.last()).toHaveText('+8')
    const label = group.locator('.palm-ui-avatar__fallback')
    await expect(label).toHaveText(['WW', 'AB', 'CJ'])
    for (const size of ['sm', 'md', 'lg', 'xl']) {
      await page.evaluate(size => api.group.update({ size }), size)
      expect(await label.evaluateAll(nodes => nodes.every(node => {
        const range = document.createRange()
        range.selectNodeContents(node)
        const text = range.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        const next = node.closest('li').nextElementSibling.getBoundingClientRect()
        return text.left >= box.left - 1 && text.right <= box.right + 1
          && (getComputedStyle(node).direction === 'rtl' ? text.left >= next.right - 1 : text.right <= next.left + 1)
      })), size).toBe(true)
    }
  })
}
