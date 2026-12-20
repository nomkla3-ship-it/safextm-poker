
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 基础配置检查
    if (!env.BOT_TOKEN) {
      if (url.pathname !== "/") {
        return Response.json({
          ok: false,
          error: "BOT_TOKEN_NOT_CONFIGURED"
        }, { status: 500 });
      }
    }

    // 首页
    if (url.pathname === "/") {
      return Response.json({
        ok: true,
        project: "SafeXTM Poker",
        status: "running",
        version: "2.0"
      });
    }

    // 健康检查
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        status: "running",
        project: "SafeXTM Poker"
      });
    }

    // 机器人身份验证
    if (url.pathname === "/check-bot") {
      try {
        const r = await fetch(
          `https://api.safew.bot/bot${env.BOT_TOKEN}/getMe`
        );

        const d = await r.json();

        return Response.json({
          http_status: r.status,
          ok: d.ok === true,
          bot: d.result ? {
            id: d.result.id,
            username: d.result.username,
            is_bot: d.result.is_bot
          } : null,
          error: d.description || null
        });
      } catch {
        return Response.json({
          ok: false,
          error: "API_CONNECTION_FAILED"
        }, { status: 502 });
      }
    }

    // Webhook 设置页面
    if (url.pathname === "/setup") {
      return new Response(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SafeXTM 设置</title>
</head>
<body style="font-family:Arial;padding:24px">
<h2>♠ SafeXTM Poker</h2>
<p>机器人 Webhook 管理</p>
<input id="secret" type="password"
placeholder="输入 WEBHOOK_SECRET"
style="width:100%;padding:12px;box-sizing:border-box">
<br><br>
<button onclick="run('info')">检查 Webhook</button>
<button onclick="run('set')">设置 / 更新 Webhook</button>
<pre id="result" style="white-space:pre-wrap"></pre>
<script>
async function run(action) {
  const secret = document.getElementById("secret").value;
  const result = document.getElementById("result");
  result.textContent = "正在执行...";
  try {
    const r = await fetch("/webhook-admin", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({secret, action})
    });
    const d = await r.json();
    result.textContent = JSON.stringify(d, null, 2);
  } catch(e) {
    result.textContent = "请求失败，请检查网络";
  }
}
</script>
</body>
</html>`, {
        headers: {
          "Content-Type": "text/html;charset=UTF-8",
          "Cache-Control": "no-store"
        }
      });
    }

    // Webhook 管理：检查或注册
    if (url.pathname === "/webhook-admin" &&
        request.method === "POST") {

      if (!env.WEBHOOK_SECRET) {
        return Response.json({
          ok: false,
          error: "WEBHOOK_SECRET_NOT_CONFIGURED"
        }, { status: 500 });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({
          ok: false,
          error: "INVALID_JSON"
        }, { status: 400 });
      }

      if (body.secret !== env.WEBHOOK_SECRET) {
        return Response.json({
          ok: false,
          error: "SECRET_INVALID"
        }, { status: 403 });
      }

      try {
        // 先查询现有 Webhook
        const infoResponse = await fetch(
          `https://api.safew.bot/bot${env.BOT_TOKEN}/getWebhookInfo`
        );

        const info = await infoResponse.json();

        if (!info.ok) {
          return Response.json({
            ok: false,
            step: "getWebhookInfo",
            error: info.description || "WEBHOOK_INFO_FAILED"
          });
        }

        const current = info.result || {};

        // 只检查，不修改
        if (body.action === "info") {
          return Response.json({
            ok: true,
            action: "info",
            current_url: current.url || "",
            expected_url: `${url.origin}/webhook`,
            pending_update_count:
              current.pending_update_count ?? null,
            last_error_message:
              current.last_error_message || null,
            url_matches:
              current.url === `${url.origin}/webhook`
          });
        }

        // 注册或更新 Webhook
        if (body.action === "set") {
          const expectedUrl = `${url.origin}/webhook`;

          const setResponse = await fetch(
            `https://api.safew.bot/bot${env.BOT_TOKEN}/setWebhook`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                url: expectedUrl,
                secret_token: env.WEBHOOK_SECRET,
                allowed_updates: ["message"]
              })
            }
          );

          const result = await setResponse.json();

          return Response.json({
            ok: result.ok === true,
            expected_url: expectedUrl,
            result: result.result ?? null,
            error: result.description || null
          });
        }

        return Response.json({
          ok: false,
          error: "UNKNOWN_ACTION"
        }, { status: 400 });

      } catch {
        return Response.json({
          ok: false,
          error: "WEBHOOK_API_CONNECTION_FAILED"
        }, { status: 502 });
      }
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

      let update;

      try {
        update = await request.json();
      } catch {
        return Response.json({
          ok: false,
          error: "INVALID_UPDATE"
        }, { status: 400 });
      }

      const message = update.message;

      if (!message || !message.chat) {
        return Response.json({ ok: true });
      }

      // 不处理机器人自己发送的消息
      if (message.from?.is_bot) {
        return Response.json({ ok: true });
      }

      const chatId = message.chat.id;
      const text = message.text || "";

      let reply;

      if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
        reply =
          "♠️ 欢迎来到 SafeXTM Poker！\n\n" +
          "机器人已经连接成功！\n" +
          "牌桌功能正在开发中。\n\n" +
          "输入 /help 查看帮助。";
      } else if (/^\/help(?:@\w+)?(?:\s|$)/i.test(text)) {
        reply =
          "♠️ SafeXTM Poker 帮助\n\n" +
          "/start - 开始使用\n" +
          "/help - 查看帮助\n\n" +
          "更多游戏功能即将开放。";
      } else {
        reply =
          "♠️ SafeXTM Poker\n\n" +
          "收到你的消息！\n" +
          "群组 Chat ID：" + chatId;
      }

      try {
        const sendResponse = await fetch(
          `https://api.safew.bot/bot${env.BOT_TOKEN}/sendMessage`,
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

        const result = await sendResponse.json();

        if (!result.ok) {
          return Response.json({
            ok: false,
            error: result.description || "SEND_MESSAGE_FAILED"
          }, { status: 502 });
        }

        return Response.json({
          ok: true
        });

      } catch {
        return Response.json({
          ok: false,
          error: "SEND_MESSAGE_CONNECTION_FAILED"
        }, { status: 502 });
      }
    }

    return Response.json({
      ok: false,
      error: "NOT_FOUND"
    }, { status: 404 });
  }
};
