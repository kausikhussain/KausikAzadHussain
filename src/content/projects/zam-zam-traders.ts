import type { Project } from "../types";

/**
 * Zam Zam Traders storefront: construction-materials e-commerce site on Next.js.
 * Listed by the owner as freelance work ("Zam-Zam Booking Site"). No public repo, so every
 * technical claim here was verified from the live deployment and its client bundles.
 * Evidence table: docs/verification/zam-zam-traders.md
 */
export const zamZamTraders: Project = {
  slug: "zam-zam-traders",
  title: "Zam Zam Traders — Storefront",
  tagline: "A building-materials storefront with cart, checkout and a Razorpay payment path.",
  summary:
    "An e-commerce storefront for Zam Zam Traders, a seller of construction materials. It has a catalogue of 50 kg cement bags, a cart saved in the browser, a checkout that creates orders through Next.js API routes, and order history with status filters. Payment runs through simulated gateway screens unless the server enables a Razorpay Checkout path.",
  categories: ["web", "freelance"],
  featured: false,
  order: 9,
  year: "2026",
  status: { label: "Live · demo payments", tone: "live" },
  accent: "#d9a86c",
  visual: "storefront",
  visualCaption:
    "Illustrative: catalogue → cart → checkout → order status, drawn as a flow. Not a screenshot of the live site.",

  overview:
    "The site is a single Next.js App Router application deployed on Vercel. The home page renders a product grid of cement brands. A client-side cart context, saved to localStorage, feeds a slide-in cart drawer and a checkout page. Checkout sends the customer details and cart items to /api/payment/create. The server's response decides the payment path: Razorpay Checkout, or a set of clearly labelled simulated payment screens. The order then appears on an order-history page filtered by status. The source repository is not public, so the server routes are described only by how the client calls them.",
  problem:
    "Small building-materials sellers usually take orders by phone, which leaves no shared record of what was ordered, at what price or with what payment status. Buyers cannot see prices or track an order without calling.",
  whyItMatters:
    "For a local supplier, a simple catalogue with a working cart and checkout replaces phone-and-notebook ordering with a record that both sides can see. That only works if the payment and order states are explicit and honest.",
  objectives: [
    "Present a priced product catalogue that works well on a phone.",
    "Keep the cart across reloads without requiring an account.",
    "Create orders on the server and move them through explicit payment and fulfilment states.",
    "Support a real payment gateway without forcing one during development and demos.",
  ],
  solution:
    "A CartContext provider holds cart lines in React state and mirrors them to localStorage under the zamzam-cart key. The checkout page collects the delivery details and payment method, checks them on the client, then POSTs {customerDetails, items} to /api/payment/create. If the response says gateway: 'razorpay', the page loads Razorpay's checkout.js on demand and opens it with the server-issued order ID. The payment result goes to /api/payment/verify, and the shopper lands on a success or failure page. Any other gateway value routes to simulated UPI, card-OTP or net-banking screens. Order history reads /api/orders and filters by status: Pending Payment, Paid & Confirmed, Dispatched, Delivered, Failed or Refunded.",

  role: {
    title: "Developer (owner-reported freelance build)",
    team: "Owner-reported freelance project. The source is not public and the site carries no developer credit, so the build is attributed to Kausik on his own report.",
    contributions: [
      "Built the storefront: the product grid, an Amazon-style header with category menu, and the cart drawer.",
      "Implemented the localStorage-backed cart context and the checkout flow with client-side validation.",
      "Wired the checkout to the order-creation and payment-verification API routes, including the on-demand Razorpay Checkout path.",
      "Built the simulated payment screens and the order-history page with status filters.",
    ],
  },

  stack: [
    { group: "Frontend", items: ["Next.js (App Router, Turbopack build)", "React (React Compiler output)", "Tailwind CSS", "lucide-react"] },
    { group: "Server", items: ["Next.js API routes: /api/payment/create, /api/payment/verify, /api/orders"] },
    { group: "Payments", items: ["Razorpay Checkout (loaded on demand)", "Simulated gateway screens"] },
    { group: "State & hosting", items: ["React Context + localStorage cart", "Vercel"] },
  ],

  features: [
    {
      title: "Product catalogue",
      detail: "A featured grid of 50 kg cement bags from five brands, each with a price and an Add to Cart action, rendered on the server.",
      status: "implemented",
    },
    {
      title: "Persistent cart drawer",
      detail:
        "Cart lines live in a React Context and are mirrored to localStorage, so the cart survives reloads. The drawer shows the subtotal and leads to checkout.",
      status: "implemented",
    },
    {
      title: "Checkout with validation",
      detail:
        "A delivery form (receiver, mobile, address, PIN), a choice of UPI, card or net banking, and an order summary. Each method's required fields are checked before submission.",
      status: "implemented",
    },
    {
      title: "Server-side order creation",
      detail:
        "Checkout POSTs the customer details and items to /api/payment/create, which returns an order ID and the payment gateway to use. This was observed from the client. The server code is not public.",
      status: "implemented",
    },
    {
      title: "Razorpay Checkout path",
      detail:
        "When the server selects Razorpay, checkout.js is loaded at runtime and opened with the server's order ID, with the amount converted to paise. The order ID, payment ID and signature are then sent to /api/payment/verify. Whether the live deployment has Razorpay keys configured was not verified.",
      status: "prototype",
    },
    {
      title: "Simulated payment screens",
      detail:
        "The default path shows mock UPI-app, card-OTP and net-banking screens with explicit 'Simulate Success' and 'Simulate Failure' controls. No money moves on this path.",
      status: "simulated",
    },
    {
      title: "Order history with status filters",
      detail:
        "Lists orders from /api/orders with tabs for Pending Payment, Paid & Confirmed, Dispatched, Delivered, Failed and Refunded.",
      status: "implemented",
    },
    {
      title: "Accounts and wider catalogue",
      detail:
        "'Sign in' and 'Account & Lists' are display-only, and the category menu lists TMT bars while the catalogue shows cement only.",
      status: "prototype",
    },
  ],

  architecture: {
    caption:
      "One Next.js app. The client owns the cart, the server owns orders and chooses the payment path. Server internals are inferred from client calls because the source is not public.",
    groups: [
      { id: "client", label: "Browser" },
      { id: "server", label: "Next.js API routes" },
      { id: "external", label: "Payment gateway" },
    ],
    nodes: [
      { id: "catalog", label: "Storefront", sub: "server-rendered product grid", group: "client", x: 8, y: 28 },
      { id: "cart", label: "CartContext", sub: "React state ↔ localStorage", group: "client", x: 28, y: 28 },
      { id: "checkout", label: "/checkout", sub: "address · method · summary", group: "client", x: 46, y: 52 },
      { id: "sim", label: "Simulated pay screens", sub: "UPI · card OTP · net banking", group: "client", x: 46, y: 88 },
      { id: "create", label: "/api/payment/create", sub: "order ID + gateway", group: "server", x: 70, y: 22 },
      { id: "verify", label: "/api/payment/verify", sub: "order · payment · signature", group: "server", x: 70, y: 62 },
      { id: "orders", label: "/api/orders", sub: "→ /orders/history · status tabs", group: "server", x: 92, y: 86 },
      { id: "rzp", label: "Razorpay Checkout", sub: "checkout.js, loaded on demand", group: "external", x: 92, y: 40 },
    ],
    edges: [
      { from: "catalog", to: "cart", label: "add to cart", kind: "data" },
      { from: "cart", to: "checkout", label: "line items", kind: "data" },
      { from: "checkout", to: "create", label: "POST customer + items", kind: "data" },
      { from: "create", to: "rzp", label: "gateway = razorpay", kind: "control" },
      { from: "create", to: "sim", label: "otherwise: simulated", kind: "control" },
      { from: "rzp", to: "verify", label: "signature trio", kind: "data" },
      { from: "sim", to: "verify", label: "simulated SUCCESS / FAILED", kind: "data" },
      { from: "verify", to: "orders", label: "order status", kind: "data" },
    ],
  },

  workflow: [
    { title: "Browse", detail: "The shopper sees the cement catalogue with prices and adds bags to the cart from the product grid." },
    {
      title: "Review the cart",
      detail: "The cart drawer shows the lines and subtotal. The cart is saved to localStorage, so closing the tab does not lose it.",
    },
    {
      title: "Check out",
      detail: "The shopper enters delivery details and picks a payment method. The page validates the required fields for that method.",
    },
    {
      title: "Create the order",
      detail: "The server creates an order from the customer details and items, and returns its ID and the gateway to use.",
    },
    {
      title: "Pay",
      detail:
        "On the Razorpay path, the gateway modal opens and the result is posted for verification. Otherwise the simulated screens let a demo choose success or failure.",
    },
    {
      title: "Track",
      detail: "The shopper lands on a success or failure page, and the order appears in order history under its current status.",
    },
  ],

  decisions: [
    {
      title: "Client-side cart in localStorage",
      context: "Shoppers should be able to build a cart without creating an account.",
      choice: "Keep the cart in a React Context provider and mirror it to localStorage on every change.",
      tradeoff:
        "There is no sign-up friction and the cart survives reloads. However, it does not follow the shopper across devices, and the server must treat client-sent items as untrusted when it creates an order.",
    },
    {
      title: "The server decides the payment path",
      context: "The same checkout has to work in demos without live keys and in production with them.",
      choice:
        "/api/payment/create returns a gateway field. The client opens Razorpay only when that field is 'razorpay', and falls back to labelled simulated screens otherwise.",
      tradeoff:
        "The payment mode can switch without a client redeploy. In return, there are two code paths to test, and the simulated screens have to stay unmistakably labelled so they are never read as real payments.",
    },
    {
      title: "Load the gateway script on demand",
      context: "Most visits browse the catalogue and never reach payment.",
      choice: "Inject checkout.js only when a Razorpay payment starts, instead of loading it on every page.",
      tradeoff:
        "Browsing pages stay lighter. The trade-off is that a network failure surfaces at the worst moment, at payment time, so the loader needs its own error handling (an alert today).",
    },
    {
      title: "Verify on the server before declaring success",
      context: "Client-side 'payment succeeded' callbacks can be forged.",
      choice:
        "Send Razorpay's order ID, payment ID and signature to /api/payment/verify, and route to the success page only when it returns success: true.",
      tradeoff:
        "This is the correct shape for gateway integrations. Because the server code is not public, this case study can show the client half but cannot show the verification itself.",
    },
  ],

  challenges: [
    {
      problem: "Razorpay expects amounts in the smallest currency unit, while the store prices in rupees.",
      solution: "The checkout passes amount × 100 (paise) with currency INR, using the order created on the server.",
    },
    {
      problem: "A payment can succeed, fail or be abandoned, and the shopper needs a clear outcome in each case.",
      solution:
        "The handler routes to /checkout/success with the order ID, or to /checkout/failure with a reason. Dismissing the modal resets the loading state instead of leaving the page stuck.",
    },
    {
      problem: "The checkout flow had to be demonstrable without charging real money.",
      solution:
        "Simulated UPI, card-OTP and net-banking screens post an explicit SUCCESS or FAILED outcome (tagged gateway: 'simulated') to the same verify endpoint, so they exercise the real success and failure routes. The controls are named 'Simulate Success' and 'Simulate Failure'.",
    },
    {
      problem: "Orders move through more states than paid and unpaid.",
      solution:
        "Order history models six states (Pending Payment, Paid & Confirmed, Dispatched, Delivered, Failed, Refunded) with a filter tab for each.",
    },
  ],

  snippets: [
    {
      title: "Cart context mirrored to localStorage (de-minified)",
      language: "javascript",
      source: "Deployed client bundle (CartContext chunk), de-minified. No public repo.",
      code: `const CartContext = createContext(undefined);

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem("zamzam-cart");
    if (saved) {
      try { setCart(JSON.parse(saved)); } catch { console.error("Failed to parse cart"); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("zamzam-cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, qty) =>
    setCart((lines) =>
      lines.find((l) => l.id === product.id)
        ? lines.map((l) => (l.id === product.id ? { ...l, quantity: l.quantity + qty } : l))
        : [...lines, { ...product, quantity: qty }],
    );
  // removeFromCart, clearCart, cartTotal …
}`,
    },
    {
      title: "Server-chosen gateway, then verification (de-minified)",
      language: "javascript",
      source: "Deployed client bundle (checkout chunk), de-minified. No public repo.",
      code: `const res = await fetch("/api/payment/create", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ customerDetails, items: cart }),
});
const order = await res.json();
if (order.gateway !== "razorpay") return showSimulatedScreen(method);
const rzp = new window.Razorpay({
  key: order.keyId,
  amount: 100 * order.amount, // rupees → paise
  currency: "INR",
  order_id: order.razorpayOrderId,
  handler: async (r) => {
    const v = await fetch("/api/payment/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.orderId, gateway: "razorpay", paymentDetails: {
        razorpay_order_id: r.razorpay_order_id,
        razorpay_payment_id: r.razorpay_payment_id,
        razorpay_signature: r.razorpay_signature } }),
    }).then((x) => x.json());
    router.push(v.success ? \`/checkout/success?orderId=\${order.orderId}\` : "/checkout/failure");
  },
});
rzp.open();`,
    },
  ],

  // Live link intentionally withheld: see docs/verification/zam-zam-traders.md ("Privacy hold").
  results: ["Deployed on Vercel."],
  lessons: [
    "Let the server own the payment mode. One checkout can then serve demos and production without diverging builds.",
    "Simulated payment screens are useful, but only when they are labelled so plainly that nobody mistakes them for the real thing.",
    "Marketing copy on a storefront ('same-day delivery', 'trusted supplier') is the business's claim to make, not the developer's. A portfolio should describe the software, not the shop.",
    "Order and customer data needs access control from the first commit, even in a demo.",
  ],
  future: [
    "Planned: customer accounts, so order history is scoped to the signed-in buyer.",
    "Planned: server-side re-pricing of cart lines from the catalogue when an order is created.",
    "Planned: the TMT bar catalogue that the category menu already lists.",
    "Planned: Razorpay webhooks to reconcile payments that complete after the browser closes.",
  ],
  links: [],
  kaiPrompts: [
    "How does the Zam Zam checkout decide between Razorpay and simulated payments?",
    "How is the cart kept across page reloads?",
    "What parts of the Zam Zam storefront are simulated?",
  ],
  sources: ["docs/verification/zam-zam-traders.md"],
};
