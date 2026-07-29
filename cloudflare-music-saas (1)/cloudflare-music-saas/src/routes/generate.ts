import { Hono } from 'hono';
import { createAuth } from '../auth.js';
import { createSong } from '../lib/musicapi.js';

const app = new Hono();

app.post('/', async (c) => {
  const auth = createAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'Not signed in' }, 401);

  const { description, title, tags } = await c.req.json();
  if (!description) return c.json({ error: 'description is required' }, 400);

  const userId = session.user.id;
  const creditsRemaining = session.user.creditsRemaining ?? 0;
  if (creditsRemaining <= 0) {
    return c.json({ error: 'Out of credits. Upgrade your plan to generate more songs.' }, 403);
  }

  const db = c.env.DB;
  const generationId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO generations (id, user_id, prompt, tags, title, status) VALUES (?, ?, ?, ?, ?, 'pending')`
    )
    .bind(generationId, userId, description, tags || null, title || null)
    .run();

  try {
    const webhookUrl = `${c.env.SITE_URL}/api/webhooks/musicapi`;
    const result = await createSong(c.env, {
      description,
      title,
      tags,
      webhookUrl,
      webhookSecret: c.env.MUSICAPI_WEBHOOK_SECRET,
    });

    await db
      .prepare(`UPDATE generations SET status = 'running', musicapi_task_id = ? WHERE id = ?`)
      .bind(result.task_id, generationId)
      .run();

    // Deduct credit only after MusicAPI accepted the job.
    await db
      .prepare(`UPDATE user SET credits_remaining = credits_remaining - 1 WHERE id = ?`)
      .bind(userId)
      .run();

    return c.json({ generationId, taskId: result.task_id });
  } catch (err) {
    await db.prepare(`UPDATE generations SET status = 'failed' WHERE id = ?`).bind(generationId).run();
    return c.json({ error: String(err.message || err) }, 502);
  }
});

// List the signed-in user's generations (dashboard polls this).
app.get('/', async (c) => {
  const auth = createAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'Not signed in' }, 401);

  const { results } = await c.env.DB.prepare(
    `SELECT * FROM generations WHERE user_id = ? ORDER BY created_at DESC`
  )
    .bind(session.user.id)
    .all();

  return c.json({ generations: results, creditsRemaining: session.user.creditsRemaining });
});

export default app;
