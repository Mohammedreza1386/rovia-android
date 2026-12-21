export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "متد پشتیبانی نمی‌شود." },
          { status: 405 }
        );
      }

      if (!env.GROQ_API_KEY) {
        return Response.json(
          { error: "کلید Groq تنظیم نشده است." },
          { status: 500 }
        );
      }

      try {
        const body = await request.json();
        const message = String(body.message || "").trim();

        if (!message) {
          return Response.json(
            { error: "پیام خالی است." },
            { status: 400 }
          );
        }

        const history = Array.isArray(body.history)
          ? body.history
              .filter(x =>
                x &&
                ["user", "assistant"].includes(x.role) &&
                typeof x.content === "string"
              )
              .slice(-12)
          : [];

        const response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              messages: [
                {
                  role: "system",
                  content: "تو ROVIA هستی؛ یک دستیار هوش مصنوعی دقیق و دوستانه. به زبان کاربر پاسخ بده."
                },
                ...history,
                { role: "user", content: message }
              ],
              temperature: 0.7,
              max_tokens: 1500
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          return Response.json(
            { error: "خطا در ارتباط با Groq." },
            { status: 502 }
          );
        }

        return Response.json({
          reply: data.choices[0].message.content
        });

      } catch (error) {
        return Response.json(
          { error: "خطای داخلی ROVIA." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
