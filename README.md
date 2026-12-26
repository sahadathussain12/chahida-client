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
- Email: `admin@chahida.local` · Password: `Admin1234` (শুধু local demo — production-এ seed হয় না)
- Admin page-এ server order/status save করতে admin login লাগবে।
- Demo coupon: `WELCOME10` (10% ছাড়, min ৳500), `FREEDEL` (free delivery, min ৳1,000)

## Env (`.env.local`, নামগুলো `.env.example`-এ)
- `NEXT_PUBLIC_API_URL` — backend ঠিকানা, default `http://localhost:5000`
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — আসল নম্বর (88 দিয়ে); খালি থাকলে demo দেখাবে
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Google login button চালু করতে (server-এ
  একই ID `GOOGLE_CLIENT_ID` হিসেবে লাগবে, **secret লাগবে না**; Google Cloud
  Console-এ Authorized JavaScript origin `http://localhost:3100` + deploy
  domain যোগ করতে হবে; খালি থাকলে button disabled "setup বাকি" দেখাবে)
- `NEXT_PUBLIC_SITE_URL` — নিজের domain (SEO/sitemap), local `http://localhost:3100`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe test card payment-এর জন্য
  (`pk_test_...`; secret key server-এ থাকে, এখানে নয়)

## Folders
- `app/` — pages (home, product, checkout, orders, vault, assistant, login,
  register, admin, seller)
- `components/` — animated hero, store/cart, agent chat + voice call,
  WhatsApp, chrome (nav/hamburger/bottom nav/cart drawer/footer)
- `lib/` — `data.ts` seed catalog, `commerce.ts` coupon/zone,
  `agent.ts` assistant logic, `api.ts` server calls, `auth.ts` session

## Deploy + SEO + analytics
Deploy order (এই ক্রমে):
1. আগে **chahida-server** deploy করো (Vercel/Render/Railway), live URL নাও।
2. এই client Vercel-এ import করো; env-এ বসাও `NEXT_PUBLIC_API_URL`
   (server-এর live URL), `NEXT_PUBLIC_SITE_URL` (client-এর live URL),
   `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`,
   `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — value গুলো Vercel-এর env box-এ
   নিজে বসাও, chat/GitHub-এ নয়। Env বদলালে redeploy লাগবে।
3. Server-এর `CLIENT_URL`-এ client-এর live domain বসিয়ে server redeploy।
4. Google Cloud Console-এ Authorized JavaScript origin-এ client domain যোগ।
5. Live site-এ test: home, login (email + Google), order (COD), admin।
- SEO: `app/sitemap.ts`, `app/robots.ts`, OpenGraph metadata ready।
- Admin analytics card server `/api/analytics` থেকে আসে (admin login লাগবে)।
