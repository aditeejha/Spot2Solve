# Spot2Solve — Interview Prep

Questions you're likely to get about this project, with strong answers. Practice saying these out loud.

---

## "Walk me through the project."

> Spot2Solve is a full-stack civic-issue reporting platform. A citizen photographs a pothole; the photo is classified by Gemini AI, geolocated, auto-routed to the right municipal department, and put on an SLA deadline. The assigned officer works it through an accept → start → resolve pipeline with photo proof, and the issue only closes when the *citizen* verifies the fix with a star rating. There are three roles — citizen, authority, admin — each with a completely different UI, plus a public transparency layer: live maps, heatmaps, and ward report cards graded A–F. React 19 + Express 5 + Prisma 7 + PostgreSQL.

## "Why three roles, and how is RBAC enforced?"

> Roles map to real-world actors. Enforcement is server-side: a JWT middleware verifies identity, then a `authorizeRoles` middleware gates each route; services add object-level checks (only the assigned officer can resolve; only thread participants can read a private chat). The frontend's ProtectedRoute is UX, not security. Crucially, public registration can only create citizens — authority accounts are provisioned by an admin with government ID and a one-time generated password, so privilege can't be self-assigned.

## "How does the AI part work? What if it's wrong?"

> Gemini receives the first report photo and returns a title, category, severity, and confidence. I treat that as untrusted input: the category passes through a normalizer with an alias map (POTHOLE → ROAD_DAMAGE) and falls back to OTHER, so a hallucinated label can't violate the database enum. I actually hit this in testing — Gemini returned "POTHOLE", which wasn't in my enum, and crashed the insert until I added normalization. Good story about defensive integration with LLMs.

## "How do duplicates get handled?"

> Three layers. Preventive: when a reporter sets a location, the app runs a haversine query for open issues within 500 m of the same category and offers one-tap upvoting instead of filing. Structural: the schema separates Issue (the real-world problem) from Complaint (one person's report), so multiple reports naturally attach to one issue. Corrective: admins can merge — upvotes transfer to the original and the duplicate closes pointing at it.

## "Explain the SLA / escalation system."

> Admins put a deadline on an issue. A background job runs every minute: past-deadline SLAs get marked breached and the issue flips to SLA_BREACHED, then escalates — an Escalation row with an incrementing level, and notifications to every admin, the assigned officer, and everyone watching the issue. Deadlines enforce themselves; no human has to notice. In a multi-instance deployment I'd move the job to a dedicated worker with a queue, and I can explain why (duplicate firing across instances).

## "How do notifications work?"

> One choke point: `createNotification` writes the in-app row and fires an email if SMTP is configured. On top of that, `notifyIssueWatchers` computes the audience per event — upvoters union complainants, deduplicated, minus the actor — so upvoting an issue effectively subscribes you to it. Every state transition calls it. Email is fire-and-forget so a mail failure can't block a status change.

## "Why is the timeline trustworthy?"

> Every status change and its StatusHistory row are written in the same Prisma transaction — the state and its history can't diverge. That same append-only table doubles as the admin audit log: who changed what, when, with what note and photo. I got an evidence trail without building separate audit infrastructure.

## "What was the hardest bug?"

> Two good ones. First, the Gemini enum crash above. Second, a classic auth trap: the connection string password contained an `@` (`Aditee@2005@localhost`) which broke URL parsing until percent-encoded — a nice lesson in why connection strings need URL encoding. Also: stale JWTs stranded users on broken dashboards; I fixed it with an Axios response interceptor that catches any 401, clears the token, and redirects to login — the app self-heals.

## "How would you scale this?"

> In order: (1) cursor pagination on issue lists — right now they load everything; (2) move the SLA job out of process into a worker with a queue so multiple API instances don't double-fire; (3) cache the public issues and stats endpoints with invalidation on writes; (4) a geo index (PostGIS) once nearby-search outgrows the in-memory haversine; (5) swap chat polling for WebSockets — it's isolated to one component and one service, deliberately.

## "What would you do differently for production?"

> Auth: short-lived access token + httpOnly refresh cookie instead of a 7-day JWT in localStorage (XSS surface). Validation: zod schemas at the route boundary. Rate limiting on auth and anonymous reporting. Automated tests — the API is currently verified by scripted end-to-end HTTP calls, which found real bugs, but supertest coverage of the RBAC matrix is the obvious next step. And image thumbnailing via Cloudinary transforms for list views.

## "Why Prisma 7 / what's a driver adapter?"

> Prisma 7 dropped the Rust query engine binary in favor of driver adapters — my client talks to Postgres through the standard `pg` driver via `@prisma/adapter-pg`. I also hit the operational side: migrations via `prisma migrate` with a config file, and the generated client living in-repo, which means `prisma generate` must run after every schema change — I automated my way around a stale-client bug that produced "Unknown field" runtime errors.

## "What's the data model's cleverest part?"

> Issue vs Complaint separation. An issue is the pothole; complaints are the people who reported it. It makes deduplication natural, lets anonymous reports (complaint with null citizen) coexist with logged-in ones, powers "50 upvotes = mandate" prioritization, and keeps the citizen-verification loop attached to the person who actually reported it.

## Rapid-fire facts

- **~45 API endpoints** across 10 route modules; role-gated with two middleware layers
- **14 Prisma models**, 5 migrations, 12-state issue status enum
- **3 UI themes** from one token system (light citizen, dark citizen, Night Watch operations)
- **8 computed achievement badges**, points economy (+5 report, +5 verify, +10 confirmed fix)
- External services: **Cloudinary** (photos + voice notes), **Gemini** (classification), **Nominatim** (reverse geocoding), **SMTP** (optional email)
- Verified end-to-end: anonymous report → assignment → progress update → resolve with proof → citizen verification with rating → watcher notifications → audit log
