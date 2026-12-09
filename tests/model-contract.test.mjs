import test from 'node:test'
import assert from 'node:assert/strict'
import {
  avatarInitials, avatarPresentation, avatarGroupPresentation, avatarSizes, avatarShapes, avatarGroupLayouts,
  profileCardPresentation, profileImageSource, PROFILE_CARD_LABELS,
} from '../dist/index.js'

test('avatar presentation preserves explicit options and first and last initials', () => {
  const props = Object.freeze({ name: ' Ada Byron Lovelace ', src: null, size: 'xl', shape: 'rounded', tone: 'green' })
  assert.deepEqual(avatarPresentation(props), { name: 'Ada Byron Lovelace', src: '', initials: 'AL', size: 'xl', shape: 'rounded', tone: 'green' })
  assert.equal(avatarInitials('Ada Byron Lovelace', '  '), 'AL')
  assert.equal(avatarInitials('', ' custom '), 'custom')
  assert.equal(avatarInitials(), '')
  assert.deepEqual(avatarPresentation({ name: ' Ada ', src: ' photo.jpg ', fallback: ' xy ', size: 'sm', shape: 'circle', tone: 'blue' }), {
    name: 'Ada', src: 'photo.jpg', initials: 'xy', size: 'sm', shape: 'circle', tone: 'blue',
  })
  assert.deepEqual(avatarSizes, ['sm', 'md', 'lg', 'xl'])
  assert.deepEqual(avatarShapes, ['circle', 'rounded'])
  assert.deepEqual(avatarGroupLayouts, ['stack', 'row'])
})

test('initials work on hosts without Intl.Segmenter without splitting supplementary code points', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter')
  try {
    Object.defineProperty(Intl, 'Segmenter', { configurable: true, writable: true, value: undefined })
    assert.equal(avatarInitials('𐐷 person'), '𐐏P')
    assert.equal(avatarInitials(' Ada Byron Lovelace '), 'AL')
    assert.equal(avatarInitials('👩🏽‍💻 Developer'), '👩D')
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Segmenter', descriptor)
    else delete Intl.Segmenter
  }
  assert.equal(avatarInitials('👩🏽‍💻 Developer'), '👩🏽‍💻D')
})

test('avatar groups distinguish typed IDs, preserve order and normalize optional presentation', () => {
  const items = Object.freeze([Object.freeze({ id: 1, name: ' Ada ' }), Object.freeze({ id: '1', name: 'Grace' }), Object.freeze({ id: 3, name: '  ' })])
  const all = avatarGroupPresentation({ items })
  assert.deepEqual(all, { visible: [...items], hidden: [], overflowName: '', label: 'Участники', size: 'md', shape: 'circle', layout: 'stack' })
  for (const [index, item] of all.visible.entries()) assert.equal(item, items[index])
  for (const max of [undefined, -Infinity, Infinity, NaN, 100]) assert.deepEqual(avatarGroupPresentation({ items, max }).visible, items)
  const calls = []
  const limited = avatarGroupPresentation({ items, max: 0, label: '', size: 'lg', shape: 'rounded', layout: 'row', moreLabel(count) { calls.push(count); return 'Hidden: ' + count } })
  assert.deepEqual(calls, [3])
  assert.deepEqual(limited, { visible: [], hidden: [...items], overflowName: 'Hidden: 3. Ada, Grace', label: '', size: 'lg', shape: 'rounded', layout: 'row' })
  assert.equal(avatarGroupPresentation({ items, max: 1 }).overflowName, 'Ещё 2. Grace')
  assert.equal(avatarGroupPresentation({ items, max: 2 }).overflowName, 'Ещё 1')
  assert.deepEqual(avatarGroupPresentation({ items: [], max: 1, moreLabel: () => assert.fail('No overflow') }).hidden, [])
  assert.throws(() => avatarGroupPresentation({ items: [{ id: 'x', name: 'One' }, { id: 'x', name: 'Two' }], max: 0 }), TypeError)
})

test('profile presentation uses independent default labels and preserves explicit empty or false values', () => {
  const defaults = { verifiedLabel: 'Подтверждённый профиль', contactLabel: 'Связаться', saveLabel: 'Сохранить профиль' }
  assert.deepEqual(PROFILE_CARD_LABELS, defaults)
  assert.ok(Object.isFrozen(PROFILE_CARD_LABELS))
  assert.throws(() => { PROFILE_CARD_LABELS.saveLabel = 'Unexpected' }, TypeError)
  assert.deepEqual(profileCardPresentation({ name: 'Ada' }), { name: 'Ada', imageSrc: '', imageAlt: 'Ada', ...defaults, stats: [] })
  for (const source of [undefined, null, '', ' \t ']) assert.equal(profileImageSource(source), '')
  const stats = Object.freeze([Object.freeze({ label: 'Rating', value: 4.9, kind: 'rating' }), Object.freeze({ label: 'Status', value: 'Online' })])
  const props = Object.freeze({ name: 'Ada', imageSrc: ' /photo.png ', imageAlt: 'Portrait', verified: false, verifiedLabel: '', contactLabel: '', saveLabel: 'Save', description: 'Bio', stats })
  assert.deepEqual(profileCardPresentation(props), { ...props, imageSrc: '/photo.png' })
  const explicit = profileCardPresentation({ name: 'Ada', verified: true, verifiedLabel: 'Verified', contactLabel: 'Contact', imageAlt: '' })
  assert.equal(explicit.verified, true)
  assert.equal(explicit.verifiedLabel, 'Verified')
  assert.equal(explicit.contactLabel, 'Contact')
  assert.equal(explicit.imageAlt, '')
})
