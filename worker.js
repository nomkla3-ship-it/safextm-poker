
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });

    // 检查配置
    if (!env.BOT_TOKEN && url.pathname !== "/") {
      return json({
        ok: false,
        error: "BOT_TOKEN_NOT_CONFIGURED"
      }, 500);
    }

    // 首页
    if (url.pathname === "/") {
      return json({
        ok: true,
        project: "SafeXTM Poker",
        status: "running",
        version: "3.0"
      });
    }

    // 健康检查
    if (url.pathname === "/health") {
      return json({
        ok: true,
        status: "running",
        project: "SafeXTM Poker",
        version: "3.0"
      });
    }

    // 机器人身份检查
    if (url.pathname === "/check-bot") {
      try {
        const r = await fetch(
          `https://api.safew.bot/bot${env.BOT_TOKEN}/getMe`
        );
        const d = await r.json();

        return json({
          http_status: r.status,
          ok: d.ok === true,
          bot: d.result ? {
            id: d.result.id,
            username: d.result.username,
            is_bot: d.result.is_bot
          } : null,
          error: d.description || null
        });
      } catch (e) {
        return json({
          ok: false,
          error: "BOT_API_CONNECTION_FAILED"
        }, 502);
      }
    }

    // Webhook 设置页面
    if (url.pathname === "/setup") {
      const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SafeXTM Webhook 设置</title>
</head>
<body style="font-family:Arial;padding:20px">
<h2>♠ SafeXTM Poker</h2>
<p>机器人 Webhook 管理</p>
<input id="secret" type="password"
placeholder="输入 WEBHOOK_SECRET"
style="width:100%;padding:13px;box-sizing:border-box">
<br><br>
<button onclick="run('info')">检查 Webhook</button>
<button onclick="run('set')">设置 / 更新 Webhook</button>
<pre id="result" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
<script>
async function run(action) {
  const secret = document.getElementById("secret").value;
  const result = document.getElementById("result");
  if (!secret) {
    result.textContent = "请先输入 WEBHOOK_SECRET";
    return;
  }
  result.textContent = "正在执行...";
  try {
    const r = await fetch("/webhook-admin", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({secret, action})
    });
    const d = await r.json();
    result.textContent = JSON.stringify(d, null, 2);
  } catch (e) {
    result.textContent = "请求失败，请检查网络";
  }
}
</script>
</body>
</html>`;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    // Webhook 管理
    if (url.pathname === "/webhook-admin" &&
        request.method === "POST") {
      if (!env.WEBHOOK_SECRET) {
        return json({
          ok: false,
          error: "WEBHOOK_SECRET_NOT_CONFIGURED"
        }, 500);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({
          ok: false,
          error: "INVALID_JSON"
        }, 400);
      }

      if (body.secret !== env.WEBHOOK_SECRET) {
        return json({
          ok: false,
          error: "SECRET_INVALID"
        }, 403);
      }

      const expectedUrl = `${url.origin}/webhook`;

      try {
        if (body.action === "info") {
          const r = await fetch(
            `https://api.safew.bot/bot${env.BOT_TOKEN}/getWebhookInfo`
          );
          const d = await r.json();

          if (!d.ok) {
            return json({
              ok: false,
              step: "getWebhookInfo",
              error: d.description || "WEBHOOK_INFO_FAILED"
            });
          }

          const current = d.result || {};

          return json({
            ok: true,
            current_url: current.url || "",
            expected_url: expectedUrl,
            url_matches: current.url === expectedUrl,
            pending_update_count:
              current.pending_update_count ?? null,
            last_error_message:
              current.last_error_message || null
          });
        }

        if (body.action === "set") {
          const r = await fetch(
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

          const d = await r.json();

          return json({
            ok: d.ok === true,
            expected_url: expectedUrl,
            result: d.result ?? null,
            error: d.description || null
          });
        }

        return json({
          ok: false,
          error: "UNKNOWN_ACTION"
        }, 400);
      } catch (e) {
        return json({
          ok: false,
          error: "WEBHOOK_API_CONNECTION_FAILED"
        }, 502);
      }
    }

    // 机器人消息发送
    async function sendMessage(chatId, text, keyboard = false) {
      const payload = {
        chat_id: chatId,
        text
      };

      if (keyboard) {
        payload.reply_markup = {
          keyboard: [
            [
              { text: "⚙️ 创建牌桌" },
              { text: "💰 玩家上下分" }
            ],
            [
              { text: "📋 积分记录" },
              { text: "🎮 加入游戏" }
            ]
          ],
          resize_keyboard: true,
          is_persistent: true
        };
      }

      const r = await fetch(
        `https://api.safew.bot/bot${env.BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      return await r.json();
    }

    // 接收机器人平台消息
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
        return json({
          ok: false,
          error: "INVALID_UPDATE"
        }, 400);
      }

      const message = update.message;

      if (!message || !message.chat) {
        return json({ ok: true });
      }

      if (message.from?.is_bot) {
        return json({ ok: true });
      }

      const chatId = message.chat.id;
      const text = (message.text || "").trim();

      const command = text.split("@")[0].toLowerCase();

      let reply = "";
      let showMenu = false;

      // 开始
      if (command === "/start") {
        reply =
          "♠️ 欢迎来到 SafeXTM Poker！\n\n" +
          "请选择下方菜单：";
        showMenu = true;
      }

      // 帮助
      else if (command === "/help") {
        reply =
          "♠️ SafeXTM Poker 帮助\n\n" +
          "⚙️ 创建牌桌：创建游戏牌桌\n" +
          "💰 玩家上下分：管理员筹码管理\n" +
          "📋 积分记录：查看积分记录\n" +
          "🎮 加入游戏：打开游戏入口";
        showMenu = true;
      }

      // 创建牌桌
      else if (text === "⚙️ 创建牌桌") {
        reply =
          "⚙️ 创建牌桌\n\n" +
          "牌桌创建功能正在接入。\n" +
          "目前还不能创建真实牌局。";
        showMenu = true;
      }

      // 玩家上下分
      else if (text === "💰 玩家上下分") {
        reply =
          "💰 玩家上下分\n\n" +
          "此功能仅限授权管理员使用。\n" +
          "管理员身份验证和上下分记录功能尚未接入。";
        showMenu = true;
      }

      // 积分记录
      else if (text === "📋 积分记录") {
        reply =
          "📋 积分记录\n\n" +
          "积分记录功能正在开发，暂时没有可查询的数据。";
        showMenu = true;
      }

      // 加入游戏
      else if (
        text === "🎮 加入游戏" ||
        text === "加入"
      ) {
        reply =
          "🎮 娱乐德州扑克，点击下面链接进入游戏：\n\n" +
          "https://sfw.bar/LuoliTest2026_Bot/WePoker";
        showMenu = true;
      }

      // 其他消息
      else {
        reply =
          "♠️ SafeXTM Poker\n\n" +
          "请使用下方四个菜单按键操作，或输入 /start。";
        showMenu = true;
      }

      try {
        const result = await sendMessage(
          chatId,
          reply,
          showMenu
        );

        if (!result.ok) {
          return json({
            ok: false,
            error: result.description || "SEND_MESSAGE_FAILED"
          }, 502);
        }

        return json({ ok: true });
      } catch (e) {
        return json({
          ok: false,
          error: "SEND_MESSAGE_CONNECTION_FAILED"
        }, 502);
      }
    }

    return json({
      ok: false,
      error: "NOT_FOUND"
    }, 404);
  }
};
