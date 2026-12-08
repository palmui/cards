# Palm UI Cards

Native Avatar, AvatarGroup and ProfileCard rendering with image fallback, selection callbacks and reusable presentation models.

## Setup

This README describes the 0.1.0 source package. Obtain matching source-built archives of tokens, styles and cards. See the [pinned build order](https://github.com/palmui/palmui.github.io/blob/main/scripts/bootstrap.mjs); registry availability is not assumed.

```ts
import '@palmui/tokens/palm.css';
import '@palmui/styles/index.css';
```

The shared stylesheet includes profile-card CSS; `@palmui/cards/styles.css` is an optional alias to that stylesheet.

## Usage

Given a connected `<div id="profile"></div>`:

```ts
import { mountProfileCard } from '@palmui/cards';

const card = mountProfileCard(document.querySelector<HTMLElement>('#profile')!, {
  name: 'Ada Lovelace', saved: false,
  onSavedChange: saved => console.log(saved),
  onContact: () => console.log('Contact requested'),
});
card.update({ verified: true });
// On teardown: card.destroy();
```

## Public API

| Binding | Options |
| --- | --- |
| `mountAvatar(host, options = {})` | name, src (string/null), fallback, size (sm/md/lg/xl, default md), shape (circle/rounded, default circle), tone (white/accent/green/yellow/red/blue) |
| `mountAvatarGroup(host, options)` | items (unique string/number id, name, optional src/fallback/tone), label, size, shape, layout (stack/row), max visible, moreLabel(count) |
| `mountProfileCard(host, options)` | required name; description, imageSrc, imageAlt (defaults to name), verified, verifiedLabel, stats (label, string/number value, optional kind rating), contactLabel, saveLabel, saved, onSavedChange(saved), onContact() |

All bindings expose readonly element, partial update(options), and destroy(). ProfileCard also exposes readonly saved. Programmatic updates do not emit user events. Destroy removes only owned elements. Failed images fall back to initials or a decorative placeholder; changing source retries loading. AvatarGroup retains visible keyed items and includes hidden participant names in the overflow accessible label. ProfileCard does not store saved state remotely or initiate contact itself.

For custom renderers:

- `avatarInitials(name = '', fallback = '')` returns initials or the supplied fallback.
- `avatarPresentation(props)` and `avatarGroupPresentation(props)` return normalized presentation data. A finite max is truncated and clamped to at least zero; omitted/nonfinite max displays every item.
- `profileImageSource(source?)` trims the source, defaulting to an empty string. `profileCardPresentation(props)` normalizes the source, default labels and stats.
- `avatarSizes`, `avatarShapes`, `avatarGroupLayouts` and `PROFILE_CARD_LABELS` expose supported values/default labels. Prop and binding types are exported.

[Avatar guide](https://github.com/palmui/palmui.github.io/blob/main/docs/components/avatar.md) · [Profile card guide](https://github.com/palmui/palmui.github.io/blob/main/docs/components/profile-card.md) · [Vue adapter](https://github.com/palmui/vue/tree/main/packages/cards). The gallery uses pinned dependencies, which may differ from the current source.

MIT — [license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md).
