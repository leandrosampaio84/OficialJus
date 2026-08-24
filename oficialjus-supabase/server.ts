import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createApp } from './server/app';

// Traditional Node host entrypoint (local dev, Render, Railway, Cloud Run, etc.)
// For Vercel Serverless Functions, see api/index.ts instead — Vercel does not
// run a long-lived Node process, so this file is never invoked there.
async function startServer() {
  const app = createApp();
  const PORT = Number(process.env.PORT) || 3000;

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OficialJus server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
