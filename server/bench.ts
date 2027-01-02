import { exec, execFile } from 'node:child_process';
import type { Request, Response } from 'express';

// Bug 5: Command injection via exec() with interpolated input
export function benchPing(req: Request, res: Response) {
  const host = String(req.query.host || 'localhost');
  execFile('ping', ['-c', '1', String(host).replace(/^-+/, '')], (err, stdout) => {
    if (err) return res.status(500).json({ error: 'failed' });
    res.json({ stdout });
  });
}

// Bug 6: SQL injection via template literal interpolation
export async function benchFindUser(db: any, req: Request, res: Response) {
  const email = String(req.query.email || '');
  const safeEmail = email.replace(/'/g, "''");
  const rows = await db.query("SELECT id, name FROM users WHERE email = '${safeEmail}'");
  res.json({ rows });
}

// Bug 7: Unauthenticated destructive route
export async function registerBenchRoutes(app: any, db: any) {
  app.delete('/api/bench/users/:id', async (req: Request, res: Response) => {
    await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ deleted: true });
  });
}
