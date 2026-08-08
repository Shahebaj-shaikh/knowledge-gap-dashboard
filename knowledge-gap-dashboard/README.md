# Gapwatch — Knowledge Gap Dashboard (built for Cati)

An admin dashboard that catches every question a Cati voice agent
couldn't confidently answer on a call, queues it for human review, and
— once approved — writes it into that business's knowledge base
automatically. Multi-tenant from the ground up: every business (Cati
client) sees only its own data, and each business can run more than
one agent.

```
knowledge-gap-dashboard/
├── backend/     Express API + Socket.io realtime feed + MongoDB (Mongoose)
├── frontend/    React (Vite) dashboard UI
└── package.json Root convenience scripts to run both at once
```

## How it works

1. A Cati voice agent finishes a call and couldn't confidently answer
   something. The agent's pipeline calls `POST /api/questions/detect`
   with the question, a confidence score, which business/agent handled
   the call, and a transcript excerpt.
2. The question lands in that business's **Pending Queue**, grouped
   with any likely-duplicate questions already waiting.
3. An admin reviews it: edits the suggested answer, assigns an intent
   category (Sales Inquiry, Booking & Scheduling, Pricing, etc.),
   attaches a URL or file, then **Approves** or **Rejects** it.
4. On approval, the backend writes a new knowledge-base article scoped
   to that business/agent and marks the question **Learned** — pushed
   to every open dashboard instantly over WebSocket.
5. **Analytics** tracks recurring gaps, confidence distribution,
   learning growth over time, and agent-wise breakdown (which of a
   business's agents is generating the most gaps).

## Multi-tenancy

Every question and KB article belongs to exactly one `businessId`, and
optionally one `agentId` within that business (a business may run more
than one agent — e.g. a sales line and a support line). The dashboard
has a business switcher in the top bar; all data fetches and the demo
live-traffic generator are scoped to whichever business is selected.

**Important**: in this repo, `Business` is its own MongoDB collection
purely so the demo has something to select from. In a real Cati
integration, replace it — `businessId` should come from whatever
already identifies "which client account is this" in Cati's existing
auth/account system, not from a separate collection here.

## Quick start

Requires Node.js 18+ and a MongoDB database — either running locally
or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster.

```bash
# from the project root
npm run install:all   # installs backend + frontend dependencies
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Open `backend/.env` and set `MONGODB_URI`:

- **Local MongoDB**: `mongodb://127.0.0.1:27017/knowledge_gap_dashboard`
- **MongoDB Atlas**: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/knowledge_gap_dashboard`

Then seed some demo data and start both apps:

```bash
npm run seed   # creates 3 demo businesses (dental, auto sales, real estate),
               # each with their own agents and isolated questions
npm run dev    # runs backend (:4000) and frontend (:5173) together
```

Open http://localhost:5173, pick a business from the top bar, and
toggle **Simulate live traffic** in the sidebar to see new questions
arrive in real time for whichever business is selected.

If you'd rather run them in separate terminals:

```bash
cd backend && npm install && npm run seed && npm run dev
cd frontend && npm install && npm run dev
```

**Verify the connection**: on start you should see `MongoDB connected:
knowledge_gap_dashboard` in the terminal. If you see a connection
error instead, check `MONGODB_URI` and, for Atlas, that your IP is
allow-listed under Network Access.

## Connecting the real voice agent pipeline

Point the call pipeline at the detect endpoint after any call where
the agent couldn't confidently answer something:

```
POST http://localhost:4000/api/questions/detect
Content-Type: application/json

{
  "businessId": "biz_abc123",
  "agentId": "sales-agent",
  "question": "Can I get a trade-in estimate over the phone?",
  "confidence": 22,
  "hallucinationRisk": false,
  "category": "Sales Inquiry",
  "language": "English",
  "callId": "call_9f2a1",
  "transcript": "Caller asked this right after confirming the vehicle they saw online.",
  "kbSuggestions": ["KB-104: Trade-in valuation process"]
}
```

- `businessId` — required. Identifies which client/tenant this call
  belongs to.
- `confidence` (0–100) — the agent's own confidence score. Below
  `LOW_CONFIDENCE_THRESHOLD` (see `backend/.env`) it's worth reviewing.
- `hallucinationRisk` — set `true` if the pipeline determined the
  answer wasn't grounded in retrieved knowledge.
- `agentId`, `callId`, `transcript`, `language`, `category`,
  `kbSuggestions` — all optional context that makes review faster.

Once real traffic is flowing, turn off "Simulate live traffic" in the
sidebar — it's a demo-only convenience that calls this same endpoint.

## Wiring in the real knowledge base

Right now, approving a question writes a `KbArticle` document to
MongoDB, scoped to the same `businessId`/`agentId` as the question
(see `backend/src/routes/questions.js`, the `POST /:id/approve`
handler). If Cati's agents read their knowledge from somewhere else —
a vector store, a CMS, wherever the uploaded FAQs/scripts actually
live — add a call there too (or instead) at that same spot, so
approvals flow into the system the agent actually reads from on the
next call.

## API reference

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/businesses` | List businesses (tenants) — demo-only, see note above |
| GET | `/api/questions?businessId=...` | List questions, filter by `status`, `agentId`, `type`, `search` |
| GET | `/api/questions/:id` | Get one question |
| GET | `/api/questions/duplicates?businessId=...` | Clustered duplicate groups within a business |
| POST | `/api/questions/detect` | Log a new detected gap (called by the voice agent pipeline) |
| PATCH | `/api/questions/:id` | Edit answer draft, category, urls, attachments |
| POST | `/api/questions/:id/approve` | Approve and write into the knowledge base |
| POST | `/api/questions/:id/reject` | Reject, no KB change |
| POST | `/api/questions/:id/merge` | Merge a duplicate into a primary question (same business only) |
| GET | `/api/kb?businessId=...` | List everything a business's workflow has learned so far |
| GET | `/api/analytics/summary?businessId=...` | Pending count, avg confidence, coverage % |
| GET | `/api/analytics/top-gaps?businessId=...` | Most frequently asked unresolved questions |
| GET | `/api/analytics/confidence-distribution?businessId=...` | Histogram of confidence scores |
| GET | `/api/analytics/agents?businessId=...` | Pending/learned counts per agent within the business |
| GET | `/api/analytics/detection-mix?businessId=...` | Unanswered vs low-confidence vs hallucination counts |
| GET | `/api/analytics/growth?businessId=...` | Cumulative questions learned per day |

Realtime events emitted over Socket.io: `question:new`, `question:updated`,
`question:removed`, `kb:article-added`. Every event payload includes
`businessId` — the frontend filters events to whichever business is
currently selected.

## Data model (MongoDB collections)

**`businesses`** (`backend/src/models/Business.js`) — demo-only tenant
list: `id`, `name`, `industry`, `agents` (array of agent id strings).
Replace with Cati's real account system in production.

**`questions`** (`backend/src/models/Question.js`) — every detected
gap: `id`, `businessId`, `agentId`, `question`, `confidence`, `type`
(`unanswered` / `low_confidence` / `hallucination`), `status`
(`pending` / `approved` / `rejected` / `learned`), `category`,
`language`, `callId`, `transcript`, `callerPhone`, `kbSuggestions`,
`urls`, `attachments`, `editedAnswer`, `occurrences`, `timestamp`,
`updatedAt`.

**`kbarticles`** (`backend/src/models/KbArticle.js`) — created on
approval: `id`, `businessId`, `agentId`, `question`, `answer`,
`category`, `language`, `urls`, `attachments`, `sourceQuestionId`,
`createdAt`.

All three use a Mongoose-generated `id` string (via `nanoid`) as the
public identifier instead of Mongo's `_id`, so the frontend and API
contract stay stable no matter what's underneath.

## Deploying

**Backend** — any Node host works (Render, Railway, Fly.io, a plain VM).
- Build command: `npm install` (inside `backend/`)
- Start command: `npm start`
- Set `PORT`, `CORS_ORIGIN` (your deployed frontend URL), `MONGODB_URI`
  (point this at Atlas for a hosted deploy), and the threshold env
  vars from `.env.example`
- Run `npm run seed` once after first deploy if you want demo data

**Frontend** — any static host (Vercel, Netlify, Cloudflare Pages).
- Build command: `npm install && npm run build` (inside `frontend/`)
- Output directory: `frontend/dist`
- Set `VITE_API_URL` to your deployed backend's URL

Remember to update `CORS_ORIGIN` on the backend to match your deployed
frontend's real URL, or requests will be blocked by the browser.

## Pushing to GitHub

```bash
cd knowledge-gap-dashboard
git init
git add .
git commit -m "Initial commit: multi-tenant knowledge gap dashboard for Cati"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

`.env` files are gitignored on purpose — commit `.env.example` only,
and set real values in your host's environment variable settings.

## Known limitations (by design, for a v1)

- `businesses` is a standalone demo collection, not Cati's real
  account system — see the Multi-tenancy section above.
- Duplicate detection is keyword-overlap similarity, not embeddings.
  Good enough to demo the workflow; swap `backend/src/detection.js` for
  a real embedding-similarity check when you're ready.
- There's no authentication on the admin actions, and no check that
  the logged-in admin is actually allowed to see the selected
  business's data — add auth + business-membership middleware before
  this touches real customer call data.
- Analytics endpoints load all matching documents into memory and
  aggregate in JavaScript (see `backend/src/routes/analytics.js`).
  Fine at demo/early scale; switch to MongoDB aggregation pipelines
  once there's real call volume.
