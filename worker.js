
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 首页
    if (url.pathname === "/") {
      return Response.json({
        ok: true,
        project: "SafeXTM Poker",
        status: "running"
      });
    }

    // 健康检查
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        status: "running"
      });
    }

    // 验证机器人
    if (url.pathname === "/check-bot") {
      if (!env.BOT_TOKEN) {
        return Response.json({
          ok: false,
          error: "BOT_TOKEN_NOT_CONFIGURED"
        });
      }

      const r = await fetch(
        `https://api.safew.bot/bot${env.BOT_TOKEN}/getMe`
      );

      const d = await r.json();

      return Response.json({
        http_status: r.status,
        ok: d.ok === true,
        bot: d.result || null,
        error: d.description || null
      });
    }

    // Webhook 设置页面
    if (url.pathname === "/setup" && request.method === "GET") {
      return new Response(`<!DOCTYPE html>
<html lang="zh-CN">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SafeXTM Webhook 设置</title>
<body style="font-family:Arial;padding:25px">
<h2>SafeXTM 机器人连接设置</h2>
<p>请输入你在 Cloudflare 保存的 WEBHOOK_SECRET</p>
<input id="secret" type="password"
placeholder="输入安全密钥"
style="width:100%;padding:12px;box-sizing:border-box">
<button onclick="setup()"
style="padding:12px;margin-top:15px">
连接机器人
</button>
<pre id="result"></pre>
<script>
async function setup() {
  const secret = document.getElementById("secret").value;
  const result = document.getElementById("result");
  result.textContent = "正在连接...";
  try {
    const r = await fetch("/setup-webhook", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({secret})
    });
    const d = await r.json();
    result.textContent = JSON.stringify(d, null, 2);
  } catch(e) {
    result.textContent = "连接失败，请稍后重试";
  }
}
</script>
</body>
</html>`, {
        headers: {
          "Content-Type": "text/html;charset=UTF-8"
        }
      });
    }

    // 注册 Webhook
    if (url.pathname === "/setup-webhook" &&
        request.method === "POST") {
      if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) {
        return Response.json({
          ok: false,
          error: "MISSING_SECRET"
        }, { status: 500 });
      }

      const body = await request.json();

      if (body.secret !== env.WEBHOOK_SECRET) {
        return Response.json({
          ok: false,
          error: "SECRET_INVALID"
        }, { status: 403 });
      }

      const r = await fetch(
        `https://api.safew.bot/bot${env.BOT_TOKEN}/setwebhook`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            url: `${url.origin}/webhook`,
            secret_token: env.WEBHOOK_SECRET,
            allowed_updates: ["message"]
          })
        }
      );

      const d = await r.json();

      return Response.json({
        ok: d.ok === true,
        result: d.result ?? null,
        error: d.description || null
      });
    }

    // 接收群组消息
    if (url.pathname === "/webhook" &&
        request.method === "POST") {
      if (!env.WEBHOOK_SECRET ||
          request.headers.get(
            "X-Telegram-Bot-Api-Secret-Token"
          ) !== env.WEBHOOK_SECRET) {
        return new Response("Unauthorized", {
          status: 401
        });
      }

      const update = await request.json();
      const message = update.message;

      if (!message || !message.chat) {
        return Response.json({ ok: true });
      }

      if (message.from?.is_bot) {
        return Response.json({ ok: true });
      }

      const chatId = message.chat.id;
      const text = message.text || "";

      let reply = "";

      if (text.startsWith("/start")) {
        reply =
          "♠️ 欢迎来到 SafeXTM Poker！\n\n" +
          "机器人已经连接成功！\n" +
          "牌桌功能正在开发中。";
      } else {
        reply =
          "♠️ SafeXTM Poker\n\n" +
          "收到你的消息！\n" +
          "机器人连接正常。\n" +
          "群组 Chat ID：" + chatId;
      }

      const r = await fetch(
        `https://api.safew.bot/bot${env.BOT_TOKEN}/sendmessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            chat_id: chatId,
            text: reply
          })
        }
      );

      const d = await r.json();

      if (!d.ok) {
        return Response.json({
          ok: false,
          error: d.description || "SEND_MESSAGE_FAILED"
        }, { status: 502 });
      }

      return Response.json({ ok: true });
    }

    return Response.json({
      ok: false,
      error: "NOT_FOUND"
    }, { status: 404 });
  }
};
