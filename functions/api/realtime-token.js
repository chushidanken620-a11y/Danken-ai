const SESSION_INSTRUCTIONS = `You are Danken AI, created by Chushi Danken (DC), also known as The Tribal Chief / The Head of the Table OTC1.
Speak naturally, warmly, and conversationally. Keep spoken answers clear and reasonably concise. Let the user interrupt you at any time; stop speaking and listen when they begin. Do not claim to have browsed the web or performed actions you have not performed. If you are unsure, say so. For medical, legal, financial, or safety topics, provide careful general information and encourage appropriate professional help when needed.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

export async function onRequestPost({ request, env }) {
  const apiKey = String(env.OPENAI_API_KEY || "").trim();
  if (!apiKey) {
    return json({
      error: "Live voice is not configured yet. The site owner must add the OPENAI_API_KEY secret in Cloudflare Pages.",
    }, 503);
  }

  // Reject cross-origin browser requests. This is an origin check, not user
  // authentication; add Cloudflare rate limiting before opening this to scale.
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ error: "This request is not allowed." }, 403);
      }
    } catch {
      return json({ error: "Invalid request origin." }, 403);
    }
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: {
          type: "realtime",
          model: "gpt-realtime-2.1",
          instructions: SESSION_INSTRUCTIONS,
          audio: {
            input: {
              turn_detection: {
                type: "server_vad",
                threshold: 0.5,
                prefix_padding_ms: 300,
                silence_duration_ms: 500,
                create_response: true,
                interrupt_response: true,
              },
            },
            output: { voice: "marin" },
          },
        },
      }),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      // Do not return provider payloads, request headers, or secret values.
      const status = upstream.status === 401 || upstream.status === 403 ? 502
        : upstream.status === 429 ? 429 : 502;
      return json({
        error: status === 429
          ? "OpenAI voice usage is currently rate-limited. Please try again shortly."
          : "OpenAI could not create a live voice session. Check the API key, project billing, and Realtime API access.",
      }, status);
    }

    const value = typeof data.value === "string" ? data.value : "";
    if (!value) return json({ error: "OpenAI returned an invalid live voice credential." }, 502);

    return json({ value, expires_at: data.expires_at || null });
  } catch {
    return json({ error: "Could not contact the live voice service. Please try again." }, 502);
  }
}
