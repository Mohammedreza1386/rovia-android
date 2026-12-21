
export async function onRequestPost({ request, env }) {
  const apiKey = env.GROQ_API_KEY;

  if (!apiKey) {
    return Response.json(
      { error: "کلید Groq در Cloudflare ثبت نشده است." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));

    const message =
      typeof body.message === "string"
        ? body.message.trim().slice(0, 6000)
        : "";

    if (!message) {
      return Response.json(
        { error: "پیام خالی است." },
        { status: 400 }
      );
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            item =>
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
          )
          .slice(-12)
          .map(item => ({
            role: item.role,
            content: item.content.slice(0, 6000)
          }))
      : [];

    const messages = [
      {
        role: "system",
        content:
          "تو Rovia هستی، یک دستیار هوش مصنوعی دوستانه، دقیق و مفید. به زبان کاربر پاسخ بده. اگر جواب چیزی را نمی‌دانی، صادقانه بگو."
      },
      ...history,
      { role: "user", content: message }
    ];

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages,
          temperature: 0.7,
          max_tokens: 1500
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return Response.json(
        {
          error: "پاسخ‌گویی هوش مصنوعی ناموفق بود.",
          details: data?.error?.message || `خطای سرویس (${response.status})`
        },
        { status: 502 }
      );
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      return Response.json(
        { error: "پاسخ معتبری دریافت نشد." },
        { status: 502 }
      );
    }

    return Response.json({ reply: reply.trim() });
  } catch (error) {
    console.error("Rovia API error:", error);

    return Response.json(
      { error: "خطای داخلی سرور ROVO رخ داد." },
      { status: 500 }
    );
  }
}

export async function onRequest({ request }) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "متد درخواست پشتیبانی نمی‌شود." },
      { status: 405, headers: { Allow: "POST" } }
    );
  }
}
