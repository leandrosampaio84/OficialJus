import { createApp } from '../server/app';

// Vercel Serverless Function entrypoint.
// All requests to /api/* are routed here by vercel.json's rewrite rule,
// and the Express app itself handles the internal routing (/api/mandados, /api/auth/login, etc.).
//
// IMPORTANT LIMITATION: the database in server/db.ts is an in-memory store.
// On Vercel, each serverless invocation may run in a fresh/different container,
// so data written in one request is not guaranteed to be visible in the next.
// This setup is fine for demos, but for real usage you'll want to replace
// server/db.ts with a real persistent database (Postgres, Supabase, etc.).
const app = createApp();

export default app;
