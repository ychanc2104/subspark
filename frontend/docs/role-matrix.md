# Viewer Role Matrix

## Roles
- `guest`: not logged in
- `member`: logged-in user
- `creator`: logged-in creator

## Feature Visibility

| Feature | guest | member | creator |
| --- | --- | --- | --- |
| View welcome page `/` | Yes | Yes | Yes |
| View home feed `/home` | Yes | Yes | Yes |
| Like / save / tip in feed | No (redirect to login) | Yes | Yes |
| Open messages `/messages` | No | Yes | Yes |
| Open profile `/profile` | No | Yes | Yes |
| Open new post `/post/new` | No | No | Yes |
| Open creator studio `/creator/studio` | No | No | Yes |
| Open creator withdraw `/creator/withdraw` | No | No | Yes |
| Open creator settings `/creator/settings` | No | No | Yes |
| Sidebar publish button | Login CTA | Hidden | Visible |
| Header notifications | Hidden | Visible | Visible |
| Header avatar | Login button | Visible | Visible |

## Dev Role Switching

When running `npm run dev`, use either:

1. URL query to enable switcher:
   - `http://localhost:3000/home?devRole=guest`
   - `http://localhost:3000/home?devRole=member`
   - `http://localhost:3000/home?devRole=creator`
2. After URL has `?devRole=...`, use header role switcher (desktop, top-right): `訪客 / 登入者 / 創作者`

Selected role is persisted in `localStorage` key `aiqan:dev-role`.

