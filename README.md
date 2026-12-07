# Palm UI Cards

Framework-independent presentation models and Vanilla DOM profile cards. Load `@palmui/tokens/palm.css` and `@palmui/styles/index.css` (which includes profile-card CSS). `@palmui/cards/styles.css` is an optional alias to the shared profile-card stylesheet.

```js
import { mountProfileCard } from '@palmui/cards';
const card = mountProfileCard(document.querySelector('#profile'), { name: 'Profile', saved: false, onSavedChange: saved => console.log(saved), onContact: () => {} });
card.update({ verified: true });
// card.destroy() when unmounting
```

Only the renderer-owned article is removed. Programmatic updates do not emit user events. Failed images fall back to a decorative placeholder; changing the source retries loading. The card does not store saved state remotely or initiate contact itself. `profileCardPresentation` and the exported props are available to framework adapters.

## Avatars

```js
import { mountAvatar, mountAvatarGroup } from '@palmui/cards'
const avatar = mountAvatar(document.querySelector('#avatar'), { name: 'Ada Lovelace', src: '/ada.svg' })
avatar.update({ size: 'lg' })
const group = mountAvatarGroup(document.querySelector('#team'), {
  items: [{ id: 'ada', name: 'Ada Lovelace' }, { id: 'grace', name: 'Grace Hopper' }],
  max: 1,
})
// avatar.destroy(); group.destroy() when unmounting
```

Both bindings use the shared avatar styles. Image errors display initials or a decorative icon; a changed source retries loading. Group items have unique IDs, retain DOM identity while visible, and expose hidden participant names in the overflow accessible label. The pure avatar presentation functions are also exported for framework adapters.
