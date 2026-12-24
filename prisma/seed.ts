import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Role } from "../generated/prisma/enums";
import { dayIn, recentMonths, startOfDay } from "../src/lib/date-range";
import { WORKSPACE_PLANS } from "../src/lib/plans";
import { db } from "../src/server/db";
import { loadSampleData } from "../src/server/sample-data";
import { hashSecret, randomToken } from "../src/server/secrets";

// Safe to run again: it replaces only the demo workspace and the four demo people.

const DEMO_PASSWORD = "cadence-demo"; // Public on purpose, and written in the README.
const SLUG = "getcadence";
const TIMEZONE = "America/New_York";
const PEOPLE: { name: string; email: string; role: Role }[] = [
  { name: "Jordan Blake", email: "jordan@getcadence.example", role: "OWNER" },
  { name: "Ava Thompson", email: "ava@getcadence.example", role: "ADMIN" },
  { name: "Liam Chen", email: "liam@getcadence.example", role: "MEMBER" },
  { name: "Sofia Rossi", email: "sofia@getcadence.example", role: "VIEWER" },
];
const INVITED: { email: string; role: Role }[] = [
  { email: "noah@getcadence.example", role: "MEMBER" },
  { email: "mia@getcadence.example", role: "ADMIN" },
];

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The seed creates accounts with a public password. Never run it in production.");
  const now = new Date();

  await db.workspace.deleteMany({ where: { slug: SLUG } });
  await db.user.deleteMany({ where: { email: { in: PEOPLE.map((p) => p.email) } } });

  const { id: workspaceId } = await db.workspace.create({
    data: { name: "Cadence Inc.", slug: SLUG, timezone: TIMEZONE, plan: "PRO" },
  });

  const password = await hashPassword(DEMO_PASSWORD);
  for (const [i, { name, email, role }] of PEOPLE.entries()) {
    const id = randomUUID();
    await db.user.create({
      data: {
        id, name, email, company: "Cadence Inc.", activeWorkspaceId: workspaceId,
        accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password } },
        memberships: { create: { workspaceId, role, notificationsReadAt: new Date(0), createdAt: new Date(now.getTime() + i) } },
      },
    });
  }
  await db.invitation.createMany({
    data: INVITED.map((invite) => ({
      ...invite, workspaceId, tokenHash: hashSecret(randomToken()), expiresAt: new Date(now.getTime() + 7 * 86_400_000),
    })),
  });

  const { seatPriceCents } = WORKSPACE_PLANS.PRO;
  await db.invoice.createMany({
    data: recentMonths(dayIn(TIMEZONE, now), 3).map((day, i) => ({
      workspaceId, number: `INV-${String(229 + i).padStart(4, "0")}`, status: "PAID" as const,
      amountCents: seatPriceCents * PEOPLE.length, issuedAt: startOfDay(TIMEZONE, day),
    })),
  });

  await loadSampleData(workspaceId, TIMEZONE, now);

  const [customers, visits, pageViews] = await Promise.all([
    db.customer.count({ where: { workspaceId } }), db.visit.count({ where: { workspaceId } }), db.pageView.count({ where: { workspaceId } }),
  ]);
  console.log(`Seeded ${customers} customers, ${visits} visits and ${pageViews} page views.`);
  console.log(`Sign in as ${PEOPLE[0].email} with password "${DEMO_PASSWORD}".`);
}

main().finally(() => db.$disconnect());
