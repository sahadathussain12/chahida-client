# Chahida Client (চাহিদা — Frontend)

Next.js App Router + TypeScript + Tailwind. Animated hero banner, storefront,
product detail, cart, checkout UI, My Orders, Digital Warranty Vault,
AI assistant widget + `/assistant`, admin dashboard (product **edit/delete**),
seller dashboard at `/dashboard/seller` (stats + own product add/edit/delete),
WhatsApp button.

## Run
```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL + WhatsApp number
npm run dev                  # http://localhost:3100
```

Backend: run **chahida-server** separately (port 5000).
If the server is offline, the client falls back to seed/local data,
so the preview still works.

## Folders
- `app/` — pages (home, product, checkout, orders, vault, assistant, admin, seller)
- `components/` — animated hero, store/cart, agent chat, WhatsApp, chrome
- `lib/` — `data.ts` seed catalog, `agent.ts` assistant logic, `api.ts` server calls
