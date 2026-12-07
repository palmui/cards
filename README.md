# Palm UI Cards

Framework-independent presentation models and Vanilla DOM profile cards. Load `@palmui/tokens/palm.css` and `@palmui/styles/index.css` (which includes profile-card CSS). `@palmui/cards/styles.css` is an optional alias to the shared profile-card stylesheet.

```js
import { mountProfileCard } from '@palmui/cards';
const card = mountProfileCard(document.querySelector('#profile'), { name: 'Profile', saved: false, onSavedChange: saved => console.log(saved), onContact: () => {} });
card.update({ verified: true });
// card.destroy() when unmounting
```

Only the renderer-owned article is removed. Programmatic updates do not emit user events. Failed images fall back to a decorative placeholder; changing the source retries loading. The card does not store saved state remotely or initiate contact itself. `profileCardPresentation` and the exported props are available to framework adapters.
