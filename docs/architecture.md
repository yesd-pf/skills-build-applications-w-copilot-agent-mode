# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Build route sections as React components that fetch through `src/api/client.ts`; render explicit loading, empty, success, and accessible error states with Bootstrap.
- Logic tier decision: Use Express routes only for HTTP parsing and responses, and put validation, lookup, aggregation, and suggestion behavior in explicit TypeScript service functions.
- Data tier decision: Put required fields and relationships in Mongoose schemas, seed stable demo fixtures with upserts, and preserve existing collections rather than clearing data.
- Activity tracking approach: Validate activity `userId` and `teamId` before Mongoose casts; resolve existing records, compute points, and return deliberate `4xx` responses for invalid input.
- Team management approach: Require a team name and mascot with an array of member references; validate in the Mongoose schema and expose team creation/listing through API services.
- Leaderboard approach: Aggregate activity points by team, sort totals descending, assign 1-based ranks, and return only `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Match the normalized user email to a seeded user, derive the primary recommendation from goal or recent activity, and include a reason tied to that matching data.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Status: 4 failures, 1 pass. Missing required validation in the User, Team, Activity, and Workout schemas.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Status: 4 failures. Invalid activity/team input is currently unimplemented (501); leaderboard aggregation and workout matching/reasoning are incomplete.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Status: 15 failures. All route surfaces remain pending and lack loading, empty, success, and accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Status: Pass. No TypeScript build errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Status: Pass. TypeScript and Vite production build succeed.

Implementation order:
1. Add Mongoose data validation and relationships; run the data-tier tests.
2. Complete stable seed fixtures and existing team membership reconciliation.
3. Implement backend service behavior, starting with activities and teams, then leaderboard and workout suggestions.
4. Run the API tests after each backend capability.
5. Implement the shared frontend API client and route states, one capability at a time.
6. Run frontend tests, then both build commands.
