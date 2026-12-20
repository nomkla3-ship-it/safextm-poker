export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/check-bot") {
      if (!env.BOT_TOKEN) {
        return Response.json({
          ok: false,
          error: "未配置 BOT_TOKEN"
        }, { status: 500 });
      }

      try {
        const response = await fetch(
          `https://api.safew.bot/${env.BOT_TOKEN}/getMe`
        );

        const data = await response.json();

        return Response.json({
          http_status: response.status,
          ok: data.ok === true,
          username: data.result?.username || null,
          is_bot: data.result?.is_bot ?? null,
          error: data.description || data.message || null
        });
      } catch (error) {
        return Response.json({
          ok: false,
          error: "请求接口失败，请检查网络或 API 服务"
        }, { status: 502 });
      }
    }

    return new Response("SafeXTM Poker 后端已连接！");
  }
};
