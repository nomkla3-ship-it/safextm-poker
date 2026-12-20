
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 首页：检查后端
    if (url.pathname === "/") {
      return Response.json({
        ok: true,
        project: "SafeXTM Poker",
        message: "SafeXTM Poker 后端已连接！"
      });
    }

    // 检查机器人身份
    if (url.pathname === "/check-bot") {
      if (!env.BOT_TOKEN) {
        return Response.json({
          ok: false,
          error: "BOT_TOKEN_NOT_CONFIGURED"
        }, { status: 500 });
      }

      try {
        const response = await fetch(
          `https://api.safew.bot/bot${env.BOT_TOKEN}/getMe`
        );

        const data = await response.json();

        return Response.json({
          http_status: response.status,
          ok: data.ok === true,
          bot: data.result
            ? {
                id: data.result.id,
                username: data.result.username,
                is_bot: data.result.is_bot
              }
            : null,
          error: data.ok === true
            ? null
            : data.description || data.error_code || "UNKNOWN_ERROR"
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: "API_CONNECTION_FAILED"
        }, { status: 502 });
      }
    }

    // 测试服务状态
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        status: "running",
        project: "SafeXTM Poker"
      });
    }

    // 未知地址
    return Response.json({
      ok: false,
      error: "NOT_FOUND"
    }, { status: 404 });
  }
};
