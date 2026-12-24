// Deterministic sample analytics data. Pure: the same `now`, `timezone` and seed give the same people,
// visits and payments (only row ids differ). Used by the seed script and by "Load sample data".

import type { CustomerStatus, Device, PaymentStatus, Plan, SubscriptionItem, Tone } from "@/generated/prisma/enums";
import { addDays, dayIn, startOfDay } from "./date-range";
import { formatMoney } from "./format";
import { PLAN_LABELS } from "./labels";
import { ADDON_PRICE_CENTS, PLAN_PRICE_CENTS } from "./plans";

const DAY = 86_400_000;
const HISTORY_DAYS = 365;
const VISIT_DAYS = 180;
const PRICE_CENTS = { ...PLAN_PRICE_CENTS, ADDON: ADDON_PRICE_CENTS };

/** Small seeded random generator (mulberry32): the same seed always gives the same numbers. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = ["Ava Thompson", "Liam Chen", "Sofia Rossi", "Noah Patel", "Mia Nguyen", "Ethan Kim", "Isabella Garcia", "Lucas Muller", "Amara Okafor", "Oliver Novak", "Chloe Dubois", "Mateo Silva", "Yuki Tanaka", "Hannah Berg", "Omar Haddad", "Grace Lee", "Daniel Ivanov", "Priya Sharma", "Felix Wagner", "Zoe Andersson", "Leo Marchetti", "Nina Kowalski", "Diego Torres", "Freya Larsen", "Arjun Mehta", "Emma Whitfield", "Kenji Watanabe", "Layla Hassan", "Marcus Bennett", "Elena Popova", "Theo Fischer", "Aisha Rahman", "Gabriel Costa", "Sara Lindqvist"];
const FIRST_NAMES = NAMES.map((name) => name.split(" ")[0]);
const LAST_NAMES = NAMES.map((name) => name.split(" ")[1]);
const DOMAINS = ["acme.example", "northwind.example", "monta.example", "globex.example", "initech.example", "umbra.example"];

type Weighted<T> = [T, number][];
const COUNTRIES: Weighted<string> = [["United States", 36], ["United Kingdom", 16], ["Germany", 13], ["India", 12], ["Canada", 9], ["Brazil", 6], ["Australia", 5], ["France", 3]];
const DEVICES: Weighted<Device> = [["DESKTOP", 58], ["MOBILE", 34], ["TABLET", 8]];
const BROWSERS: Weighted<string> = [["Chrome", 61], ["Safari", 22], ["Firefox", 9], ["Edge", 8]];
const MARKETING_PAGES: Weighted<string> = [["/pricing", 30], ["/features", 24], ["/blog", 18], ["/docs", 12], ["/changelog", 9], ["/integrations", 7]];
const APP_PAGES: Weighted<string> = [["/dashboard", 44], ["/login", 26], ["/docs", 12], ["/integrations", 8], ["/changelog", 6], ["/pricing", 4]];

type Customer = { id: string; name: string; email: string; plan: Plan; status: CustomerStatus; signedUpAt: Date; activatedAt: Date | null };
type Subscription = { customerId: string; item: SubscriptionItem; amountCents: number; startedAt: Date; endedAt: Date | null };
type Transaction = { customerId: string; item: SubscriptionItem; amountCents: number; status: PaymentStatus; createdAt: Date };
type Activity = { customerId: string; title: string; createdAt: Date };
type Visit = { id: string; visitorId: string; customerId: string | null; startedAt: Date; durationSec: number; pageCount: number; device: Device; browser: string; country: string };
type PageView = { visitId: string; path: string; viewedAt: Date; durationSec: number };
type Notification = { title: string; tone: Tone; createdAt: Date };

export type SampleData = {
  customers: Customer[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  activities: Activity[];
  visits: Visit[];
  pageViews: PageView[];
  notifications: Notification[];
};

export function generateSampleData(now: Date, timezone: string, seed = 20260715): SampleData {
  const data: SampleData = { customers: [], subscriptions: [], transactions: [], activities: [], visits: [], pageViews: [], notifications: [] };

  const random = seededRandom(seed);
  const chance = (probability: number) => random() < probability;
  const between = (min: number, max: number) => min + random() * (max - min);
  const pick = <T,>(options: Weighted<T>): T => {
    let roll = random() * options.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [value, weight] of options) if ((roll -= weight) <= 0) return value;
    return options[0][0];
  };
  const today = dayIn(timezone, now);
  const isPast = (date: Date) => date <= now;
  const after = (date: Date, minDays: number, maxDays: number) => new Date(date.getTime() + between(minDays, maxDays) * DAY);
  /** Gives random moments on the day that was `daysAgo` days ago, never in the future.
      The timezone maths is slow, so it runs once per day instead of once per row. */
  const momentsOn = (daysAgo: number) => {
    const day = addDays(today, -daysAgo);
    const start = startOfDay(timezone, day).getTime();
    const end = Math.min(startOfDay(timezone, addDays(day, 1)).getTime(), now.getTime());
    return () => new Date(start + random() * (end - start));
  };

  // 1. Customers: signups grow over the year and dip at weekends.
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo--) {
    const progress = 1 - daysAgo / HISTORY_DAYS;
    const weekday = new Date(`${addDays(today, -daysAgo)}T00:00:00Z`).getUTCDay();
    const weekend = weekday === 0 || weekday === 6 ? 0.7 : 1;
    const count = Math.round((2 + 8 * progress) * weekend * between(0.75, 1.3));
    const moment = momentsOn(daysAgo);
    for (let i = 0; i < count; i++) addCustomer(moment());
  }

  function addCustomer(signedUpAt: Date) {
    const index = data.customers.length;
    const name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
    // The index keeps addresses unique; .example domains can never receive real mail.
    const email = `${name.toLowerCase().replace(" ", ".")}${index}@${DOMAINS[index % DOMAINS.length]}`;
    const ageDays = (now.getTime() - signedUpAt.getTime()) / DAY;
    const invited = ageDays < 6 && chance(0.12);
    const activatedAt = !invited && chance(0.62) ? after(signedUpAt, 0, 3) : null;
    const customer: Customer = {
      id: crypto.randomUUID(), name, email, plan: "FREE", signedUpAt,
      status: invited ? "INVITED" : ageDays < 14 && chance(0.35) ? "TRIALING" : chance(0.02) ? "SUSPENDED" : "ACTIVE",
      activatedAt: activatedAt && isPast(activatedAt) ? activatedAt : null,
    };
    data.customers.push(customer);
    if (customer.activatedAt) {
      data.activities.push({ customerId: customer.id, title: "Completed onboarding", createdAt: customer.activatedAt });
      if (chance(0.48)) subscribe(customer, customer.activatedAt);
      addExtraActivity(customer);
    }
    if (!invited) addCustomerVisits(customer);
  }

  // 2. Subscriptions, and a monthly payment for each during the last 90 days.
  function subscribe(customer: Customer, activatedAt: Date) {
    const startedAt = after(activatedAt, 0.5, 14);
    if (!isPast(startedAt)) return;
    const item = chance(0.13) ? "ENTERPRISE" : "PRO";
    const end = after(startedAt, 20, 1500);
    const endedAt = isPast(end) ? end : null;
    addSubscription(customer.id, item, startedAt, endedAt);
    if (chance(0.15)) addSubscription(customer.id, "ADDON", startedAt, endedAt);
    data.activities.push({ customerId: customer.id, title: `Upgraded to ${PLAN_LABELS[item]}`, createdAt: startedAt });
    if (endedAt) data.activities.push({ customerId: customer.id, title: "Moved to the Free plan", createdAt: endedAt });
    else customer.plan = item;
    if (customer.status === "TRIALING") customer.status = "ACTIVE";
  }

  function addSubscription(customerId: string, item: SubscriptionItem, startedAt: Date, endedAt: Date | null) {
    const amountCents = PRICE_CENTS[item];
    data.subscriptions.push({ customerId, item, amountCents, startedAt, endedAt });
    const until = endedAt ?? now;
    for (let time = startedAt.getTime(); time <= until.getTime(); time += 30 * DAY) {
      if (time < now.getTime() - 90 * DAY) continue;
      const roll = random();
      const status = roll < 0.03 ? "FAILED" : roll < 0.05 ? "REFUNDED" : "PAID";
      data.transactions.push({ customerId, item, amountCents, status, createdAt: new Date(time) });
    }
  }

  function addExtraActivity(customer: Customer) {
    for (const title of ["Created a new dashboard", "Invited a teammate", "Connected GitHub"]) {
      const createdAt = after(customer.signedUpAt, 1, 60);
      if (chance(0.45) && isPast(createdAt)) data.activities.push({ customerId: customer.id, title, createdAt });
    }
  }

  // 3. Visits by known customers: most come back less each week, paying ones stay longer.
  function addCustomerVisits(customer: Customer) {
    const home = { device: pick(DEVICES), browser: pick(BROWSERS), country: pick(COUNTRIES) };
    const visitorId = crypto.randomUUID();
    const free = customer.plan === "FREE";
    const ageDays = Math.floor((now.getTime() - customer.signedUpAt.getTime()) / DAY);
    for (let week = 0; week * 7 <= ageDays; week++) {
      if (!chance(week === 0 ? 1 : Math.max(free ? 0.06 : 0.42, 0.68 ** week))) continue;
      const visits = 1 + Math.floor(random() * (free ? 2 : 4));
      for (let v = 0; v < visits; v++) {
        const startedAt = week === 0 && v === 0 ? customer.signedUpAt : after(customer.signedUpAt, week * 7, week * 7 + 7);
        if (!isPast(startedAt) || now.getTime() - startedAt.getTime() > VISIT_DAYS * DAY) continue;
        addVisit({ visitorId, customerId: customer.id, startedAt, ...home }, APP_PAGES, 0.25);
      }
    }
  }

  function addVisit(base: Omit<Visit, "id" | "durationSec" | "pageCount">, pages: Weighted<string>, bounceRate: number) {
    const id = crypto.randomUUID();
    const pageCount = chance(bounceRate) ? 1 : 2 + Math.floor(random() * 3);
    let elapsed = 0;
    for (let i = 0; i < pageCount; i++) {
      const durationSec = Math.round(between(20, 260));
      const viewedAt = new Date(Math.min(base.startedAt.getTime() + elapsed * 1000, now.getTime()));
      data.pageViews.push({ visitId: id, path: pick(pages), viewedAt, durationSec });
      elapsed += durationSec;
    }
    data.visits.push({ id, ...base, durationSec: elapsed, pageCount });
  }

  // 4. Anonymous visitors to the public pages.
  for (let daysAgo = VISIT_DAYS - 1; daysAgo >= 0; daysAgo--) {
    const count = Math.round((22 + 26 * (1 - daysAgo / VISIT_DAYS)) * between(0.8, 1.2));
    const moment = momentsOn(daysAgo);
    for (let i = 0; i < count; i++) {
      addVisit({
        visitorId: crypto.randomUUID(), customerId: null, startedAt: moment(),
        device: pick(DEVICES), browser: pick(BROWSERS), country: pick(COUNTRIES),
      }, MARKETING_PAGES, 0.55);
    }
  }

  // 5. Notifications describe things that really are in the data above.
  const nameOf = new Map(data.customers.map((c) => [c.id, c.name]));
  const upgrade = data.subscriptions.filter((s) => s.item === "ENTERPRISE").sort((a, b) => +b.startedAt - +a.startedAt)[0];
  if (upgrade) data.notifications.push({ title: `${nameOf.get(upgrade.customerId)} upgraded to Enterprise`, tone: "GOOD", createdAt: upgrade.startedAt });
  const failed = data.transactions.filter((t) => t.status === "FAILED").sort((a, b) => +b.createdAt - +a.createdAt)[0];
  if (failed) data.notifications.push({ title: `Payment failed for ${nameOf.get(failed.customerId)}`, tone: "BAD", createdAt: failed.createdAt });
  const mrr = data.subscriptions.filter((s) => !s.endedAt).reduce((sum, s) => sum + s.amountCents, 0);
  data.notifications.push({ title: `MRR is now ${formatMoney(mrr)}`, tone: "INFO", createdAt: now });

  return data;
}
