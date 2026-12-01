# Verification: Zam Zam Traders storefront (`src/content/projects/zam-zam-traders.ts`)

Checked on 2026-11-07. **There is no public source repository** (`github.com/kausikhussain/zam-zam-booking-site` returns 404, and nothing in the 59-repo list matches). Every technical claim was verified from the live deployment's HTML and client JavaScript chunks (copies are in the research scratchpad).

| Claim on the page | Evidence |
| --- | --- |
| Live at zam-zam-booking-site.vercel.app | HTTP 200: https://zam-zam-booking-site.vercel.app/ (title "Zam Zam Traders - Premium Cement") |
| E-commerce storefront, not a booking site | Home page product grid, cart, `/checkout`, `/orders/history`; no booking or appointment form |
| Next.js App Router, Turbopack build, React Compiler output, Tailwind, lucide-react | `self.__next_f` RSC payload, `turbopack-*.js` chunk, `react.memo_cache_sentinel` pattern, utility classes, lucide icon names in the chunks. The exact Next.js version is **not** confirmed, so none is stated |
| 50 kg cement catalogue from five brands | Home page HTML (UltraTech, Jindal Panther, Ramco Super Steel, ACC Gold Water Shield, Ambuja Plus Roof Special). Prices are not repeated on the page |
| Category menu lists TMT bars; catalogue shows cement only | Header dropdown (All, Cement, TMT Bars) vs the product grid |
| Cart in React Context mirrored to localStorage key `zamzam-cart` | Chunk `ff322800f445d138.js` (CartContext provider with two `useEffect`s) |
| Checkout form, method choice, per-method validation | `/checkout`, chunk `090ebc9a4e5402a1.js` (`alert()` checks for card, UPI and net banking) |
| POST /api/payment/create → {orderId, gateway, keyId, amount, razorpayOrderId} | Chunk `090ebc9a4e5402a1.js` |
| Razorpay checkout.js loaded on demand; amount × 100; INR; verify via signature trio | Chunk `090ebc9a4e5402a1.js` (`K` function, `/api/payment/verify` with `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`) |
| Whether live Razorpay keys are configured | **Not verified**. The page marks the Razorpay path "prototype" |
| Simulated screens post SUCCESS/FAILED with gateway "simulated" to /api/payment/verify | Chunk `090ebc9a4e5402a1.js` (`Y` function; "Simulate Success" / "Simulate Failure" controls; "Simulated connection timeout") |
| Success/failure routes; modal dismiss resets loading | Same chunk (`/checkout/success?orderId=…`, `/checkout/failure?…&reason=…`, `modal.ondismiss`) |
| Order history with six status tabs from GET /api/orders | `/orders/history`, chunk `adc61d45a3712fab.js` |
| Sign-in / Account & Lists display-only | No auth routes or auth library found in the chunks |
| Snippets | De-minified from the two chunks above (variable names restored for readability; logic unchanged; field names verbatim) |
| Not claimed | No client name beyond "Zam Zam Traders", no real orders, no payment volume, no business claims ("#1 Trusted Supplier", "Same Day Delivery", "Since 2023") |

## Owner must confirm
- **Freelance status.** The site shows no client attribution or developer credit. Is Zam Zam Traders a real business that commissioned this build? Was it delivered and paid for? Until confirmed, consider calling it a "concept build for a local supplier" rather than freelance work.
- **Security and privacy before linking the live site.** An unauthenticated `GET /api/orders` returned order records containing a customer name, phone, address and PIN. The checkout also hard-codes the owner's real name, phone number and address as default prefill. Both should be fixed (protect or remove the endpoint, clear the prefill) **before** this page links the live URL. If they cannot be fixed, remove the `live` link from `links` and `results`.
- Whether the deployed server returns `gateway: "razorpay"` with live or test keys.
- The year (the page says "2026"; the footer reads "© 2023-2026" and there is no commit history to check).
- Any relationship to `github.com/fazil2007/zam-zam-traders` (a different deployment). Nothing on the page claims or mentions it.
- Whether he wants to publish the source. Without a repo, all evidence is the compiled bundle.

## Privacy hold (2026-11-07)

The live link is intentionally **not** shown on the portfolio. During verification, an unauthenticated `GET /api/orders` on the deployment returned customer names, phone numbers, addresses and PINs, and the checkout pre-fills the owner's real name, phone and address. Re-add the link in `src/content/projects/zam-zam-traders.ts` (`links` and `results`) only after both are fixed.

