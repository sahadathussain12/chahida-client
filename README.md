# Chahida Client (চাহিদা — Frontend)

Next.js App Router + TypeScript + Tailwind. Animated hero banner, storefront,
product detail, cart, checkout (bKash/Nagad/Rocket/Stripe/COD preview),
coupon + delivery zone, My Orders, Digital Warranty Vault, AI assistant
widget + `/assistant` (Bangla voice call), login/register, admin dashboard
(product **edit/delete**, order status, coupons, zones), seller dashboard
at `/dashboard/seller`, WhatsApp button, mobile hamburger + bottom nav.

## Run (প্রথমবার)
Backend আগে চালাও: **chahida-server** (port 5000)। তারপর:

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL + WhatsApp number বসাও
npm run dev                  # http://localhost:3100
```

Server offline থাকলে client seed/local data দিয়ে preview দেখাবে,
তাই শুধু design দেখতে backend ছাড়াও চলবে।

## Update নেওয়া (git pull)
Local file change থাকলে `git pull` abort হতে পারে
("Please commit your changes or stash them")। তখন:

```bash
git stash
git pull
npm install
npm run dev
```

তোমার `.env.local` মুছবে না — ওটা `.gitignore`-এ আছে, GitHub-এ যায় না।
`.env.example`-এ শুধু variable-এর **নাম** থাকে, কোনো secret value নেই।

## Demo admin
- Email: `admin@chahida.local` · Password: `Admin1234` (শুধু demo)
- Admin page-এ server order/status save করতে admin login লাগবে।
- Demo coupon: `WELCOME10` (10% ছাড়, min ৳500), `FREEDEL` (free delivery, min ৳1,000)

## Env (`.env.local`, নামগুলো `.env.example`-এ)
- `NEXT_PUBLIC_API_URL` — backend ঠিকানা, default `http://localhost:5000`
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — আসল নম্বর (88 দিয়ে); খালি থাকলে demo দেখাবে
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Google login button চালু করতে (server-এ
  `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`-ও লাগবে; খালি থাকলে button
  disabled "setup বাকি" দেখাবে)

## Folders
- `app/` — pages (home, product, checkout, orders, vault, assistant, login,
  register, admin, seller)
- `components/` — animated hero, store/cart, agent chat + voice call,
  WhatsApp, chrome (nav/hamburger/bottom nav/cart drawer/footer)
- `lib/` — `data.ts` seed catalog, `commerce.ts` coupon/zone,
  `agent.ts` assistant logic, `api.ts` server calls, `auth.ts` session
