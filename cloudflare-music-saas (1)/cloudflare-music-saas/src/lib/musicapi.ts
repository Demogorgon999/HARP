const BASE_URL = 'https://api.musicapi.ai';

export async function createSong(env, { description, title, tags, webhookUrl, webhookSecret }) {
  const res = await fetch(`${BASE_URL}/api/v1/sonic/create`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MUSICAPI_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      custom_mode: false,
      mv: 'sonic-v4-5',
      title: title || 'Untitled',
      tags: tags || '',
      gpt_description_prompt: description,
      webhook_url: webhookUrl,
      webhook_secret: webhookSecret,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`MusicAPI create failed (${res.status}): ${body}`);
  }
  return res.json();
}
