import { Hono } from 'hono';

const app = new Hono();

app.post('/', async (c) => {
  const secretHeader = c.req.header('x-webhook-secret');
  if (secretHeader !== c.env.MUSICAPI_WEBHOOK_SECRET) {
    return c.json({ error: 'invalid secret' }, 401);
  }

  const payload = await c.req.json();
  const { task_id, state, data } = payload;
  const status = state === 'succeeded' ? 'succeeded' : state === 'failed' ? 'failed' : 'running';

  await c.env.DB.prepare(
    `UPDATE generations SET status = ?, audio_url = ?, title = COALESCE(?, title), updated_at = datetime('now') WHERE musicapi_task_id = ?`
  )
    .bind(status, data?.audio_url ?? null, data?.title ?? null, task_id)
    .run();

  return c.json({ ok: true });
});

export default app;
