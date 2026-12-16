/* POST /api/checkout  { plan: "month" | "year" }   (signed in)
   Opens a Stripe Checkout page for Sendoff+. The customer is tied to the
   Supabase user id so the webhook can find the account afterwards. Student
   emails (.edu) get the 5% coupon applied automatically. */
import { userFromRequest, admin } from "../lib/auth.mjs";
import { stripe, SITE, PRICES, STUDENT_COUPON, isStudentEmail } from "../lib/stripe.mjs";
import { json } from "../lib/tp.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  /* Shutdown (Dec 15 2026): no new memberships, whatever the page sends. */
  return json({ ok: false, error: "Sendoff+ is closed to new members. Sendoff shuts down December 31, 2026." }, 410);
  const user = await userFromRequest(req);
  if (!user) return json({ ok: false, error: "sign in first" }, 401);
  let plan = "month", back = "/";
  try {
    const body = await req.json();
    plan = String(body?.plan ?? "month");
    /* Where to send them after paying: the page they bought from (so /preview
       stays on /preview and /?launch=1 keeps its switch), never another site. */
    const b = String(body?.back ?? "/");
    if (b.startsWith("/") && !b.startsWith("//")) back = b;
  } catch { /* defaults */ }
  const join = back.includes("?") ? "&" : "?";
  const price = PRICES[plan];
  if (!price) return json({ ok: false, error: "plan not available yet" }, 503);

  const s = stripe();
  const { data: mem } = await admin().from("memberships").select("stripe_customer_id, plan").eq("user_id", user.id).maybeSingle();
  let customer = mem?.stripe_customer_id || null;
  if (!customer) {
    const c = await s.customers.create({ email: user.email, metadata: { user_id: user.id } });
    customer = c.id;
    await admin().from("memberships").upsert({ user_id: user.id, stripe_customer_id: customer, updated_at: new Date().toISOString() });
  }
  const student = STUDENT_COUPON && isStudentEmail(user.email);
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price, quantity: 1 }],
    ...(student ? { discounts: [{ coupon: STUDENT_COUPON }] } : { allow_promotion_codes: true }),
    subscription_data: { metadata: { user_id: user.id } },
    metadata: { user_id: user.id },
    success_url: `${SITE}${back}${join}checkout=success`,
    cancel_url: `${SITE}${back}${join}checkout=cancel`,
  });
  return json({ ok: true, url: session.url, student: Boolean(student) });
};

export const config = { path: "/api/checkout" };
