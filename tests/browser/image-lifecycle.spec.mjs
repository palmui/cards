import { test, expect } from './coverage-fixture.mjs'

const graphic = '<svg xmlns="http://www.w3.org/2000/svg" width="7" height="9"><rect width="7" height="9" fill="red"/></svg>'

for (const fresh of [true, false]) {
  for (const status of [200, 404]) {
    test('initials survive pending ' + (fresh ? 'mount ' : 'replacement ') + status, async ({ page }) => {
      const { promise: held, resolve: release } = Promise.withResolvers()
      const { promise: started, resolve: markStarted } = Promise.withResolvers()
      await page.route('**/portrait.svg', async route => {
        markStarted()
        await held
        await route.fulfill({ status, contentType: 'image/svg+xml', body: status === 200 ? graphic : '' })
      })
      await page.goto('/tests/browser/avatar.html')
      await page.evaluate(async ({ fresh, graphic }) => {
        const { mountAvatar } = await import('/dist/index.js')
        const host = document.createElement('div')
        host.id = 'pending'
        document.body.append(host)
        const src = '/portrait.svg'
        window.pendingAvatar = mountAvatar(host, {
          name: 'Ada Lovelace', src: fresh ? src : 'data:image/svg+xml,' + encodeURIComponent(graphic),
        })
      }, { fresh, graphic })
      const image = page.locator('#pending img')
      const fallback = page.locator('#pending .palm-ui-avatar__fallback')
      if (!fresh) {
        await expect(image).toHaveAttribute('data-loaded', 'true')
        await image.evaluate(el => el.decode())
        await expect(fallback).toHaveCount(0)
        await page.evaluate(() => pendingAvatar.update({ src: '/portrait.svg' }))
      }
      try {
        await started
        expect(await image.evaluate(el => [el.complete, el.naturalWidth, el.hasAttribute('data-loaded')])).toEqual([false, 0, false])
        await expect(image).toBeHidden()
        await expect(fallback).toBeVisible()
        await expect(fallback).toHaveText('AL')
      } finally { release() }
      if (status === 200) {
        await expect(image).toHaveAttribute('data-loaded', 'true')
        expect(await image.evaluate(async el => { await el.decode(); return [el.naturalWidth, el.naturalHeight] })).toEqual([7, 9])
        await expect(image).toBeVisible()
        await expect(fallback).toHaveCount(0)
      } else {
        await expect(image).toHaveCount(0)
        await expect(fallback).toBeVisible()
        await expect(fallback).toHaveText('AL')
      }
    })
  }
}

for (const mode of ['document', 'open', 'closed']) {
  for (const control of ['Avatar', 'ProfileCard']) {
    test(control + ' detaches each image listener in ' + mode, async ({ page }) => {
      await page.goto('/tests/browser/avatar.html')
      const result = await page.evaluate(async ({ mode, control, graphic }) => {
        const { mountAvatar, mountProfileCard } = await import('/dist/index.js')
        const parent = document.body.appendChild(document.createElement('section'))
        const tree = mode === 'document' ? parent : parent.attachShadow({ mode })
        const host = tree.appendChild(document.createElement('div'))
        // Retain the actual nodes and callbacks. A detached image can still own a listener.
        const listeners = new Map()
        const proto = HTMLImageElement.prototype
        const add = proto.addEventListener
        const remove = proto.removeEventListener
        proto.addEventListener = function (type, handler, options) {
          if (type === 'load' || type === 'error') {
            if (!listeners.has(this)) listeners.set(this, new Map())
            listeners.get(this).set(handler, type)
          }
          return add.call(this, type, handler, options)
        }
        proto.removeEventListener = function (type, handler, options) {
          if (listeners.get(this)?.get(handler) === type) listeners.get(this).delete(handler)
          return remove.call(this, type, handler, options)
        }
        const read = image => [...listeners.get(image).values()].sort()
        const source = color => 'data:image/svg+xml,' + encodeURIComponent(graphic.replace('red', color))
        const imageProp = control === 'Avatar' ? 'src' : 'imageSrc'
        const mount = control === 'Avatar' ? mountAvatar : mountProfileCard
        try {
          const binding = mount(host, { name: 'Ada Lovelace', [imageProp]: source('red') })
          const first = host.querySelector('img')
          const initial = read(first)
          await first.decode()
          binding.update({ [imageProp]: source('blue') })
          const next = host.querySelector('img')
          const retired = read(first)
          const current = read(next)
          await next.decode()
          first.dispatchEvent(new Event('load'))
          first.dispatchEvent(new Event('error'))
          const stable = first !== next && host.querySelector('img') === next
          binding.destroy()
          binding.destroy()
          next.dispatchEvent(new Event('error'))
          return { initial, retired, current, stable, final: read(next), empty: !host.childElementCount }
        } finally {
          delete proto.addEventListener
          delete proto.removeEventListener
        }
      }, { mode, control, graphic })
      const handlers = control === 'Avatar' ? ['error', 'load'] : ['error']
      expect(result).toEqual({ initial: handlers, retired: [], current: handlers, stable: true, final: [], empty: true })
    })
  }
}
