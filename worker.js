export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/check-bot") {
      if (!env.BOT_TOKEN) {
        return new Response("未配置 BOT_TOKEN", { status: 500 });
      }

      const response = await fetch(
        `https://api.safew.bot/${env.BOT_TOKEN}/getMe`
      );

      const data = await response.json();

      return Response.json({
        ok: data.ok,
        result: data.result
          ? {
              id: data.result.id,
              is_bot: data.result.is_bot,
              username: data.result.username
            }
          : null
      });
    }

    return new Response("SafeXTM Poker 后端已连接！");
  }
};
