# Exchange Gift Bunutan 2026

Participant login + one-time secret bunot using Express, MongoDB Atlas, and separated frontend/backend files.

## Included participants
All 12 participants are preconfigured in `backend/config/participants.js`. Initial usernames and passwords are in `PARTICIPANT-CREDENTIALS.txt` (organizer-only; keep private and distribute credentials individually).

## Draw rules
- Nobody can draw themselves.
- Every active participant is assigned exactly once as a recipient.
- Jaycy Canda and Qintin Roxas are configured as a mutual pair.
- The other ten participants are assigned randomly with no self-assignments.
- A complete assignment is generated and saved on the first successful BUNOT. Each participant can only see their own recipient, and the assignment persists across sessions.
- The pairing rule is a backend configuration; the participant UI does not display assignment rules.

## Setup
1. Install Node.js 18+.
2. Extract the ZIP and open a terminal in the project root (the folder containing `package.json`).
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Set `MONGODB_URI` to your MongoDB Atlas connection string.
6. Generate a secret with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` and paste it as `SESSION_SECRET` in `.env`.
7. Run `npm run seed` to create all 12 participant accounts.
8. Run `npm run dev` and open `http://localhost:5000`.

## Important
- Use a MongoDB Atlas cluster that supports transactions (Atlas clusters do).
- Seed all accounts before anyone presses BUNOT. Do not add/remove participants after the draw begins.
- If you already generated test assignments in this database, delete all documents in the MongoDB `draws` collection before starting the real draw. Do this only before the real event; it resets existing assignments.
- Do not commit `.env` or `PARTICIPANT-CREDENTIALS.txt` to GitHub. Change credentials after distributing them if desired.
