# Cadence

Cadence is a dashboard for a software company. It answers questions like: how many people signed up, how much money comes in every month, which pages are popular, and who stopped using the product.

This README is also a lesson. It shows how the project is organised, why it is organised that way, and how the parts work together. Every path below is a real file you can open.

**Contents**

1. [What the app does](#1-what-the-app-does)
2. [Run it on your computer](#2-run-it-on-your-computer)
3. [The tools, and why](#3-the-tools-and-why)
4. [The folder structure](#4-the-folder-structure)
5. [The data model](#5-the-data-model)
6. [How the components work together](#6-how-the-components-work-together)
7. [One feature from click to database and back](#7-one-feature-from-click-to-database-and-back)
8. [SOLID, with code from this project](#8-solid-with-code-from-this-project)
9. [DRY, KISS, Law of Demeter, YAGNI](#9-dry-kiss-law-of-demeter-yagni)
10. [Sign-in and animation](#10-sign-in-and-animation)
11. [How the project was built, step by step](#11-how-the-project-was-built-step-by-step)
12. [Exercises](#12-exercises)

---

## 1. What the app does

| Screen | What you can do |
| --- | --- |
| Overview | See the rhythm of your signups (tempo, strongest weekday, what changed, in plain words), then total users, MRR, signups and active users, each compared with an earlier period |
| Analytics | Sessions, conversion funnel, devices, browsers, weekly retention, countries |
| Users | Search, filter, sort, page through, select, export to CSV, open one person, edit them |
| Revenue | MRR, ARR, churn, lifetime value, MRR by plan, recent payments |
| Pages | Views, unique visitors, average time and bounce rate for each page |
| Anywhere | Press Ctrl+K (⌘K on a Mac) to jump to a screen, change the period or find a user |
| Profile | Change your name, email, company and photo |
| Settings | Workspace, team and roles, billing, notification choices, API keys, transfer, delete |

MRR means "monthly recurring revenue": the money that comes in every month from subscriptions.

A **workspace** is one company's private area. Every new account gets its own empty workspace. A person can belong to several and switch between them.

| Role | Can do |
| --- | --- |
| Viewer | Look at everything, change nothing |
| Member | Also edit and export users |
| Admin | Also manage the team, API keys, settings and sample data |
| Owner | Also transfer or delete the workspace |

**What is only a demo.** These parts are not connected to a real service, and the screens say so:

- **Billing.** No payment provider. The plan, card and invoices are examples. The app never asks for a card number.
- **Connected accounts** (Google, GitHub, Slack). The buttons are switched off.
- **Email.** Nothing is sent. Notification choices are saved but not used yet. An invitation gives you a link to send yourself. For the same reason, email addresses are not verified and there is no "forgot password".
- **Live tracking.** Cadence does not collect events from a real website. A new workspace can load generated sample data, which is labelled "Sample data" and can be removed.

The API keys are real. Try one:

```bash
curl -H "Authorization: Bearer YOUR_KEY" "http://localhost:3001/api/v1/overview?range=7d"
```

Money in that answer is in cents.

---

## 2. Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer, and [Docker Desktop](https://www.docker.com/products/docker-desktop/), opened and running.

**Step 1. Install the packages**

```bash
npm install
```

**Step 2. Create your settings file**

```bash
cp .env.example .env
```

Make a secret, then paste it into `.env` as `BETTER_AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`.env` is in `.gitignore`, so your secret never goes to GitHub.

**Step 3. Start the database**

```bash
npm run db:up
```

**Step 4. Create the tables, then fill them with demo data**

```bash
npm run db:migrate
npm run db:seed
```

**Step 5. Start the app**

```bash
npm run dev
```

Open <http://localhost:3001> and sign in. All four people use the password `cadence-demo`:

| Email | Role |
| --- | --- |
| `jordan@getcadence.example` | Owner |
| `ava@getcadence.example` | Admin |
| `liam@getcadence.example` | Member |
| `sofia@getcadence.example` | Viewer |

Sign in as Sofia after Jordan and watch the buttons disappear.

The demo data ends on the day you ran the seed. If the charts look empty some weeks later, run `npm run db:seed` again. It replaces the demo workspace and the four demo people, and leaves other accounts alone.

### How the database works with Docker

Postgres is a database **server**: a program that waits for questions and answers them. You could install it on Windows, but then every project shares one version and one set of data. Docker runs it in a **container** instead: a small closed box with only that program inside.

`docker-compose.yml` describes the box:

```yaml
    image: postgres:16-alpine
    container_name: cadence-pg
    ports:
      - "127.0.0.1:5441:5432"
    volumes:
      - cadence-data:/var/lib/postgresql/data
```

- **image** is the recipe. Docker downloads it once.
- **ports** is a door. Postgres listens on 5432 *inside* the box. We open it as 5441 on your computer, so it does not clash with another Postgres. `127.0.0.1` means only your own computer can knock.
- **volumes** is where the data lives. The volume is separate from the box, so you can throw the box away and keep the data.

The app finds the database through `DATABASE_URL` in `.env`. Read it from left to right:

```
postgresql://cadence:cadence@127.0.0.1:5441/cadence
             user    password  address   port  database name
```

The picture is: your browser → Next.js on port 3001 → Postgres in Docker on port 5441. The browser never talks to the database.

| Command | What happens |
| --- | --- |
| `npm run db:up` | Starts the box and waits until Postgres is ready |
| `docker compose stop` | Stops it. Data stays |
| `docker compose down` | Removes the box. Data stays, because the volume stays |
| `docker compose down -v` | Removes the box **and the data**. Then migrate and seed again |
| `docker exec -it cadence-pg psql -U cadence` | Opens a prompt where you can type SQL |

A **migration** is a file with SQL that changes the shape of the database. The files are in `prisma/migrations`, in Git, so everyone builds the same tables in the same order.

### Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## 3. The tools, and why

| Tool | Job | Why this one |
| --- | --- | --- |
| Next.js (App Router) | Pages, server code, routing | The page and the query that feeds it can live side by side. No separate API project |
| TypeScript, strict | Finds mistakes before running | If a column changes, every place that uses it turns red |
| Tailwind CSS 4 | Styling | Styles sit next to the markup. Colours are variables in `src/app/globals.css` |
| PostgreSQL | Database | Very good at counting and grouping, which is most of this app |
| Prisma 7 | Talks to Postgres with types | Easy reads and writes, and raw SQL when we need it |
| Better Auth | Sign up, sign in, sessions | Password hashing and cookies are too risky to write yourself |
| Zod | Checks input | One description gives both the check and the TypeScript type |
| GSAP | Animation | Precise, and easy to clean up in React with `useGSAP` |
| Vitest | Tests | Fast, and understands TypeScript |

**Why Prisma 7 and not 8?** When this was built, the `prisma` command had a version 8, but `@prisma/client` did not, and Better Auth supported 5 to 7. All parts must agree, so 7 is the right choice.

**Not used on purpose:** a chart library, a component library, a state library. The charts are small SVG files. State lives in the URL or in one component.

---

## 4. The folder structure

```
Cadence/
├─ docker-compose.yml        The database box
├─ .env.example              Which settings you need (no real secrets)
├─ prisma/
│  ├─ schema.prisma          The data model: read this first
│  ├─ migrations/            SQL that builds the tables
│  └─ seed.ts                Creates the demo workspace and people
├─ tests/                    Unit tests for the pure rules
└─ src/
   ├─ app/                   ROUTES: folders become URLs
   │  ├─ layout.tsx          <html>, font, theme
   │  ├─ globals.css         Colours and base styles
   │  ├─ (auth)/             /sign-in and /sign-up
   │  ├─ (app)/              Everything behind sign-in
   │  │  ├─ layout.tsx       Checks the session, draws sidebar and top bar
   │  │  ├─ loading.tsx      Shown while a page loads
   │  │  ├─ error.tsx        Shown when a page breaks
   │  │  ├─ actions.ts       Server actions used by the shell
   │  │  ├─ (analytics)/     The five data screens
   │  │  │  ├─ layout.tsx    Empty state and "Sample data" bar
   │  │  │  ├─ overview/ analytics/ revenue/ pages/
   │  │  │  └─ users/        Table, filters, export, and [id]/ for one person
   │  │  ├─ profile/
   │  │  └─ settings/        One panel per tab, and their actions
   │  ├─ invite/[token]/     Accept an invitation
   │  ├─ welcome/            Create another workspace, or a first one
   │  └─ api/                Better Auth, and the public v1 endpoint
   ├─ components/            UI used by more than one screen
   │  ├─ ui/                 Buttons, cards, dialogs. Know nothing about analytics
   │  ├─ charts/             SVG charts. Know numbers and labels only
   │  ├─ motion/             All GSAP code
   │  ├─ dashboard/          Pieces that know what a KPI or cohort is
   │  ├─ shell/              Sidebar, top bar, menus
   │  └─ auth/               Sign-in form and its frame
   ├─ lib/                   PURE RULES: no database, easy to test
   └─ server/                SERVER ONLY: database, sessions, permissions
```

**Three ideas explain all of it.**

1. **Dependencies point one way.** `app` uses `components`, `server` and `lib`. `server` uses `lib`. `lib` uses neither. So you can read or test `lib` without knowing anything else.
2. **Keep things close to where they are used.** `users-table.tsx` is used by one screen, so it lives in that screen's folder. A file moves to `components` only when a second screen needs it.
3. **The dangerous code is in one place.** Everything that touches the database is in `src/server`. Most of those files start with `import "server-only"`: if a browser component imports one by mistake, the build stops.

Folders in round brackets, like `(app)`, group files without changing the URL. That is how `/overview` and `/sign-in` can have different layouts.

---

## 5. The data model

```mermaid
erDiagram
    User ||--o{ Session : "is signed in with"
    User ||--o{ Account : "has password in"
    User ||--o{ Membership : has
    User ||--o| NotificationPreference : chooses
    Workspace ||--o{ Membership : has
    Workspace ||--o{ Invitation : sends
    Workspace ||--o{ ApiKey : owns
    Workspace ||--o{ Notification : shows
    Workspace ||--o{ Invoice : "has (demo)"
    Workspace ||--o{ Customer : tracks
    Customer ||--o{ Subscription : "pays for"
    Customer ||--o{ Transaction : "is charged"
    Customer ||--o{ Activity : "timeline"
    Customer |o--o{ Visit : makes
    Visit ||--|{ PageView : contains

    User {
        string id PK
        string email UK
        string activeWorkspaceId FK
    }
    Workspace {
        string id PK
        string slug UK
        string timezone
        boolean isSampleData
    }
    Membership {
        string workspaceId FK
        string userId FK
        enum role
    }
    ApiKey {
        string display
        string hash UK
        datetime lastUsedAt
    }
    Customer {
        string workspaceId FK
        string email
        enum plan
        enum status
        datetime signedUpAt
    }
    Subscription {
        string customerId FK
        enum item
        int amountCents
        datetime startedAt
        datetime endedAt
    }
    Visit {
        string visitorId
        string customerId FK
        datetime startedAt
        enum device
        string country
    }
    PageView {
        string visitId FK
        string path
        datetime viewedAt
    }
```

`Subscription`, `Transaction`, `Activity`, `Visit` and `PageView` also have a `workspaceId`. The lines are left out to keep the picture readable.

**A name that can confuse you:** a `User` signs in to Cadence. A `Customer` is a person who uses *your* product, and is a row on the "Users" screen. They are different things, so they have different tables.

| Model | What one row means |
| --- | --- |
| `User`, `Session`, `Account`, `Verification` | Sign-in data, in the shape Better Auth needs |
| `Workspace` | One company |
| `Membership` | "This user is in this workspace with this role" |
| `Invitation` | An invite that nobody has accepted yet |
| `ApiKey` | A key, stored as a hash |
| `Notification`, `NotificationPreference` | The bell menu, and the switches in settings |
| `Invoice` | A demo invoice |
| `Customer` | A person who uses your product |
| `Subscription` | One paid item, from a start date to an end date |
| `Transaction` | One payment: paid, refunded or failed |
| `Activity` | One line in a person's timeline |
| `Visit` | One session on your product |
| `PageView` | One page seen during a visit |

**Choices worth understanding**

- **`Membership` is a table, not a column.** A user can be in many workspaces with a different role in each. The role belongs to the *pair*, so it lives between them.
- **Money is a whole number of cents.** In JavaScript `0.1 + 0.2` is `0.30000000000000004`. Cents do not have that problem.
- **Subscriptions have a start and an end.** We never overwrite a price. So we can ask "what was MRR on 1 March?" and get the true answer. If we stored only "current plan", the past would be lost.
- **`workspaceId` is repeated on every analytics table.** We could find it through `Customer`. But having it directly makes every query easy to protect and fast.
- **Every relation has a delete rule.** Deleting a workspace deletes everything inside it (`onDelete: Cascade`). The database does this, so nothing is forgotten.
- **Secrets are stored as hashes.** You can check a key against a hash, but you cannot turn a hash back into the key. A stolen database does not leak working keys.

**Indexes.** An index is like the index of a book: find a page without reading all of it. We add one for each way we really search:

- `@@index([workspaceId, startedAt])` on `Visit`: "this company's visits, in this period". It is the pattern of almost every chart.
- `@@unique([workspaceId, email])` on `Customer`: a rule *and* an index. The same email can exist in two workspaces, but not twice in one.
- `@@index([customerId, createdAt])` on `Activity`: the timeline of one person, newest first.

---

## 6. How the components work together

React components in Next.js come in two kinds:

- A **server component** runs on the server. It can read the database. Its code is never sent to the browser.
- A **client component** starts with `"use client"`. It can use state, clicks and animation. It cannot read the database.

The rule here: **the page is a server component that gets the data; small client components add the interaction.**

```mermaid
flowchart TD
    Layout["(app)/layout.tsx<br/>server"] --> Shell["AppShell<br/>client: opens the sidebar"]
    Layout --> Range["RangePicker<br/>client: writes ?range= to the URL"]
    Layout --> Bell["NotificationsMenu<br/>client"]
    Layout --> Page["overview/page.tsx<br/>server"]
    Range -. "new URL, new render" .-> Page
    Page --> PR["pageRange()<br/>who, which dates"]
    Page --> Query["getOverview()<br/>src/server/analytics.ts"]
    Query --> DB[("Postgres")]
    Page --> Reveal["Reveal<br/>client: GSAP entrance"]
    Reveal --> Kpi["KpiCard<br/>shared"]
    Reveal --> Rhythm["RhythmCard<br/>shared: words and weekdays"]
    Kpi --> Count["CountUp<br/>client: GSAP number"]
    Kpi --> Spark["Sparkline<br/>shared: plain SVG"]
    Rhythm --> Rules["rhythm()<br/>src/lib/rhythm.ts"]
    Rhythm --> Beats["BeatStrip<br/>client: hover and keys"]
    Layout --> Palette["CommandPalette<br/>client: Ctrl+K"]
```

"Shared" means the file has no `"use client"` and no server code, so it can be drawn from both sides.

**Props go down.** The page reads data once and hands each child only its part (`src/app/(app)/(analytics)/overview/page.tsx`):

```tsx
{kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
```

**State lives in the lowest place that works:**

| State | Where | Why |
| --- | --- | --- |
| Date range, search, filters, sort, page | The URL | You can reload, share the link, and use the back button |
| Is this dialog open? Which rows are ticked? | `useState` in one component | Nobody else needs to know |
| Users, keys, settings | The database | It must survive |
| Dark or light | A cookie | The server can send the right colours at once, with no flash |

There is no global store, because after this table nothing is left to put in one.

**A server component inside a client component?** Yes. `Reveal` is a client component, but it only receives `children`. The server has already drawn them. So we can animate a server page without turning the page into browser code.

**How the date range works.** You click "7D". `RangePicker` changes the URL to `?range=7d`. Next.js asks the server for the page again. `resolveRange` in `src/lib/date-range.ts` turns "7d" into exact start and end moments *in the workspace's timezone*, and also finds the seven days before that. The queries use both. No component holds the numbers in state, so they cannot go out of date.

**How the rhythm works.** The overview draws every day as a beat, and every Monday starts a new measure, like sheet music. `rhythm()` in `src/lib/rhythm.ts` turns the same daily numbers into a tempo and an average week, and `insights()` turns those into sentences. Three rules keep it honest: today is never part of an average because it is not over, weekdays are compared only after two full weeks, and when the numbers say nothing the card says nothing. `tests/rhythm.test.ts` checks all three.

---

## 7. One feature from click to database and back

The feature: Jordan changes a user from Free to Pro.

**1. The click.** `src/app/(app)/(analytics)/users/[id]/edit-user.tsx` opens a dialog. On submit it calls a function that looks normal but runs on the server:

```tsx
run(() => saveCustomer({
  id,
  name: String(form.get("name")),
```

`run` comes from `useAction` in `src/lib/use-action.ts`. It disables the button while waiting, and shows the error message if there is one.

**2. The server action.** `src/app/(app)/(analytics)/users/actions.ts`:

```ts
export async function saveCustomer(input: z.input<typeof customerSchema>) {
  return toResult(async () => {
    const { workspaceId } = await requirePermission("customers:edit");
    await updateCustomer(workspaceId, parse(customerSchema, input));
    revalidatePath("/", "layout");
  });
}
```

Anyone on the internet can call a server action by hand, without our button. So it trusts nothing.

**3. Who are you, and may you do this?** `requirePermission` in `src/server/context.ts` reads the session cookie, finds the membership in the database, and checks the role. The `workspaceId` comes from here. **The browser never sends it**, so nobody can ask for another company's.

**4. Is the input good?** `parse` runs the Zod schema from `src/lib/validation.ts`. A bad email stops here with a clear message.

**5. The database.** `updateCustomer` in `src/server/customers.ts`:

```ts
const saved = await tx.customer.updateMany({ where: { id, workspaceId }, data: details });
if (saved.count === 0) throw new UserError("That user no longer exists.");
```

Look at `where: { id, workspaceId }`. If the id belongs to another company, zero rows match, and the answer is the same as for an id that does not exist. We do not even reveal that it is real.

The same function closes the old subscription and opens a new one. All of it is inside `$transaction`: either everything is saved or nothing is. So MRR can never disagree with the plan.

**6. The way back.** `revalidatePath` tells Next.js that its pages are old. It sends fresh ones in the same answer. The badge, the timeline and the MRR on other screens are all correct, and we wrote no code to update them one by one.

```mermaid
sequenceDiagram
    participant B as EditUser (browser)
    participant A as saveCustomer (action)
    participant C as requirePermission
    participant S as updateCustomer
    participant P as Postgres
    B->>A: form values
    A->>C: customers:edit?
    C->>P: session and membership
    C-->>A: workspaceId
    A->>A: Zod check
    A->>S: workspaceId + clean values
    S->>P: one transaction
    A-->>B: ok + fresh page
```

---

## 8. SOLID, with code from this project

SOLID is five ideas for code that is easy to change. They were written for classes. React uses functions, so some fit exactly and some only in spirit. Where it is loose, this section says so.

### S: Single responsibility

*A piece of code should have one reason to change.*

CSV export has three jobs, in three places:

```ts
// src/lib/csv.ts: how to write a safe CSV cell
export function csvCell(value: string): string {

// src/server/customers.ts: which rows
export function customersForExport(workspaceId: string, query: Filters & Sorting, ids: string[]) {

// src/app/(app)/(analytics)/users/actions.ts: who may do it, and which columns
export async function exportCustomers(query: CustomerQuery, selectedIds: string[]) {
```

**What it prevents.** A cell that starts with `=` can run as a formula in Excel. That rule is alone in `csvCell`, so it has its own test in `tests/rules.test.ts`.

**Without it:**

```ts
// One function: checks the role, builds the query, escapes text, joins lines.
// To test the "=" rule you need a database, a session and a signed-in user.
```

### O: Open for extension, closed for modification

*Add something new without editing what already works.*

`src/app/(app)/settings/page.tsx`:

```tsx
const TABS = {
  general: { label: "General", render: renderGeneral },
  team: { label: "Team", render: renderTeam },
```

A new tab is one new line. The code that draws the tab bar and chooses the open tab does not change.

**Without it:**

```tsx
{tab === "general" && <GeneralForm />}
{tab === "team" && <TeamPanel />}
// ...and the same list again for the links, and again to check the URL.
```

### L: Liskov substitution

*If something says it is a button, you can use it anywhere a button works.*

React has no class inheritance here, so this one is loose. The useful version is: **a wrapper must keep the promises of the thing it wraps.** `src/components/ui/button.tsx`:

```tsx
type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button({ variant = "ghost", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
```

`disabled`, `aria-label`, `onClick` and the rest all work, because they are passed on. One honest difference: a plain HTML button inside a form submits it by default, and ours does not. That is on purpose, because accidental submits are a common bug, but it is a change you must know about.

**Without it:**

```tsx
function Button({ text, onClick }) { return <button onClick={onClick}>{text}</button>; }
// You write <Button disabled> and nothing happens. No error. Just a surprise.
```

### I: Interface segregation

*Do not make anyone depend on things they do not use.*

`src/server/customers.ts`:

```ts
type Filters = Pick<CustomerQuery, "q" | "plan" | "status">;
type Sorting = Pick<CustomerQuery, "sort" | "dir">;
```

The function that builds the `where` asks for `Filters`. The one that sorts asks for `Sorting`. The export needs both but not a page number, so it does not have to invent one.

**Without it:**

```ts
function orderBy(query: CustomerQuery)
// To sort, you must also supply a search text, a plan, a status and a page.
```

### D: Dependency inversion

*General code should not depend on specific code. Give it what it needs from outside.*

`src/components/ui/confirm-dialog.tsx` asks "are you sure?" without knowing about what:

```tsx
type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  onClose: () => void;
  action: () => Promise<ActionResult>;
  children: ReactNode;
};
```

It is used to remove a member, revoke a key and remove sample data. The dialog depends on a *shape* (a function that returns a result), and each screen supplies the real one.

**Without it:**

```tsx
import { revokeKey } from "@/app/(app)/settings/actions";
// Now a basic UI piece knows about API keys, and you need a second dialog for members.
```

**Where we do not follow it.** `src/server/customers.ts` imports `db` directly. A strict version would define a `CustomerRepository` interface and pass it in. We have one database and no plan for a second, so the interface would be extra code with no user. See YAGNI below.

---

## 9. DRY, KISS, Law of Demeter, YAGNI

### DRY: don't repeat yourself

*Each piece of knowledge has one home.* It is about knowledge, not about lines that look alike.

`src/lib/permissions.ts` is the only place that knows what a role may do:

```ts
const MEMBER: Permission[] = ["customers:edit", "customers:export"];
const ADMIN: Permission[] = [...MEMBER, "workspace:update", "members:manage", "apiKeys:manage", "sampleData:manage"];
const OWNER: Permission[] = [...ADMIN, "workspace:transfer", "workspace:delete"];
```

The server uses it to refuse, and the pages use it to hide buttons. They can never disagree.

**Without it:** `if (role === "ADMIN" || role === "OWNER")` in twenty files. One day you add a role and forget one. That one is a security hole.

**The other side.** `SaveBar` and the buttons in the edit dialog look similar. They are not merged, because they change for different reasons.

### KISS: keep it simple

*Choose the solution that is easiest to understand.*

The chosen dates live in the URL. `src/server/page-range.ts` reads them, and that is the whole "state management" of the dashboard:

```ts
return { scope: { workspaceId, timezone }, range: resolveRange(rangeParams(params), timezone, now), now };
```

**Without it:** a store for the range, an effect that watches it, a fetch, a loading flag, an error flag, and a bug where an old answer arrives after a new one.

### Law of Demeter: talk only to your neighbours

*Ask for what you need. Do not dig through one object to reach another.*

`src/components/dashboard/kpi-card.tsx`:

```tsx
type KpiCardProps = { label: string; value: number; money: boolean; delta: Delta; hint: string; trend: number[] };
```

The card does not know what a workspace, a range or a query is. You could use it in a different app.

**Without it:**

```tsx
function KpiCard({ data }) { return <p>{data.workspace.overview.kpis[0].value}</p>; }
// Rename anything on that path and the card breaks, although a card did not change.
```

It also helps privacy. Props of a client component are sent to the browser. `UsersTable` gets a finished `signedUp` text and a `canExport` yes or no, not the whole membership.

### YAGNI: you aren't gonna need it

*Do not build for a future that may never come.*

`src/lib/plans.ts` is a constant, not a table with an admin screen:

```ts
export const PLAN_PRICE_CENTS = { FREE: 0, PRO: 2900, ENTERPRISE: 49900 } as const;
```

Nobody asked to edit prices, so there is no table, form or permission for it. If someone does ask, there is one place to change. Other things left out for the same reason: a repository layer, a global store, translations.

**Without it:** a `Price` table, a cache, an edit screen and a migration, all to store three numbers.

**YAGNI is not an excuse to skip safety.** Input checks, permission checks and labels for screen readers are needed on day one.

### When two principles disagree

Open `src/app/(app)/settings/actions.ts`. Almost every action has the same three steps:

```ts
const { workspaceId } = await requirePermission("apiKeys:manage");
await revokeApiKey(workspaceId, parse(id, keyId));
revalidatePath("/settings");
```

**DRY says:** write one helper and stop repeating:

```ts
export const revokeKey = createAction("apiKeys:manage", id, revokeApiKey);
```

**KISS says:** leave it. Some actions need the user's id. Some take two inputs. Some return a value, and one ends with a redirect. The helper would need an option for each, and to understand any action you would first have to learn the helper.

**The choice:** keep the steps visible. The *knowledge* (what a role may do, what a valid id is) still has one home. Only the order of the steps repeats, and for security code it is good to see the check with your own eyes. The price is real: a new action could forget the first line. If there were fifty actions, the helper would probably win.

---

## 10. Sign-in and animation

### Sign-in

1. `src/components/auth/auth-form.tsx` sends the email and password to Better Auth at `src/app/api/auth/[...all]/route.ts`.
2. Better Auth checks the password against a slow hash, saves a `Session` row, and sets a cookie that JavaScript cannot read (`httpOnly`).
3. On every request, `getSessionUser` in `src/server/context.ts` turns the cookie into a user. No user means a redirect to `/sign-in`.
4. When an account is created, a hook in `src/server/auth.ts` creates its first workspace.

Each page asks for its own workspace, instead of trusting the layout to have done it. Next.js does not run a layout again on every navigation, so a check that exists only there can be skipped. It costs almost nothing, because `cache` keeps the answer for the rest of the request:

```ts
export const requireWorkspace = cache(async (): Promise<WorkspaceContext> => {
```

In production mode Better Auth also limits how fast you can try. If you create several accounts in a few seconds with `npm start`, you will be told to wait.

### Animation

The shared GSAP pieces are in `src/components/motion`. A few components, such as the charts and the swinging logo on the sign-in screen, add their own small animation with the same helpers. From `reveal.tsx`:

```tsx
useGSAP(() => {
  const element = root.current;
  if (!element) return;
  gsap.matchMedia().add(MOTION_OK, () => {
```

- **Cleanup.** GSAP changes elements directly, and React does not know about it. If an animation keeps running after its element is gone, you leak memory or see jumps. `useGSAP` remembers every animation created inside it and undoes them when the component leaves. With a plain `useEffect` you would have to do that yourself.
- **Reduced motion.** Some people feel sick from movement and switch it off in their system. `MOTION_OK` creates the animation only when they have not.
- **Content always appears.** The entrance starts hidden, so what if the scripts fail to load? A CSS rule in `src/app/globals.css` shows the content after one second. And `CountUp` does not wait for JavaScript to know the number: the server writes the final value, and the animation only plays on top.

---

## 11. How the project was built, step by step

The order matters. Each step stands on the one before.

1. **Read the design and list the data.** For each number on the screen: which table must it come from?
2. **Schema first.** `prisma/schema.prisma` came before any screen. A wrong button takes a minute to fix. A wrong table can take a day.
3. **Pure rules, with tests.** Dates, percentages, CSV and permissions in `src/lib`. Timezones and "the previous period" are where dashboards usually lie, so they have the most tests.
4. **The security wall.** `src/server/context.ts` and the rule "every function takes a `workspaceId`". It is easy to do first and painful to add later.
5. **Queries.** Postgres counts and the app shapes the result. Loading 50,000 page views into JavaScript to count them would be slow.
6. **Small UI pieces**, then the shell, then the screens.
7. **Forms and actions**: users, profile, settings, invitations.
8. **Animation last**, on pages that already worked without it.
9. **Try to break it** in a real browser: another company's link, a Viewer copying an Admin's request, strange values in the URL, no JavaScript, a 375 px phone.

**Decisions, and what they cost**

| Decision | Good | Cost |
| --- | --- | --- |
| Numbers come from real rows | Every screen agrees with the others | They are smaller than in the design picture |
| Charts written by hand | Small, and exactly like the design | We must handle keyboard and screen readers ourselves |
| A person's details open as a page | It has a link you can share | You leave the list. The back button returns to it |
| Role is read-only on the profile | Nobody can promote themselves | An admin must change it in Settings → Team |
| Avatars are small images inside the database | No file storage to set up | Not right for big files. Then use object storage |
| Invitations are links you copy | Honest without an email service | One more manual step |

**A real problem that came up.** Loading sample data took 39 seconds, because Prisma sent 70,000 rows as separate values. Sending the two big tables as one JSON value (`src/server/sample-data.ts`) brought it down to about 13. The lesson: write the simple version, measure, and then improve only the slow part. On a very busy computer it can still take more than a minute, so the transaction has a limit of three minutes and the screen says what is happening.

---

## 12. Exercises

Do them in order. Run `npm run typecheck` often: it tells you what you forgot.

1. **Easy. Add "14D" to the range picker.**
   *Hint:* find `RANGE_KEYS` and `PRESETS` in `src/lib/date-range.ts`, then see how `src/components/shell/range-picker.tsx` gets its buttons. Add a test for it.

2. **Easy. Add the top countries to the API answer.**
   *Hint:* the query for "Sessions by country" already exists in `src/server/analytics.ts`. The endpoint is `src/app/api/v1/overview/route.ts`. Can you do it without copying the SQL?

3. **Medium. Let a Member see API keys but not their names.**
   *Hint:* do it in `src/app/(app)/settings/page.tsx`, on the server. Why is it not enough to hide the name inside `api-keys-panel.tsx`?

4. **Medium. Add an "Add user" button.**
   *Hint:* follow section 7. You need a schema without an `id`, an action, a function in `src/server/customers.ts` and a dialog. What should happen when the email already exists?

5. **Hard. Record who changed what.**
   *Hint:* add an `AuditLog` model with `workspaceId`, `userId`, `action` and `createdAt`, and run `npx prisma migrate dev`. Write the row inside the same transaction as the change. Why does that matter? Then add a tab for it in Settings and count how many existing lines you had to edit.
