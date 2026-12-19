import { clerkInstrumentHandler } from "@clerk/mcp-tools/next";
import { createMcpHandler } from "mcp-handler";
import { mcpAuthOptions, mcpResourceUrl } from "@/lib/mcp/auth";
import { registerTools } from "@/lib/mcp/tools";

const handler = createMcpHandler(
  (server) => {
    registerTools(server);
  },
  { serverInfo: { name: "tasks", version: "1.0.0" } },
);

type RouteHandler = (req: Request) => Promise<Response>;

// clerkInstrumentHandler の resourceUrl は固定値なので、origin ごとにハンドラを作って使い回す。
// Clerk はトークンの aud にこの URL が含まれるかを検証する。
// Host ヘッダを変えたリクエストで Map が膨らみ続けないよう上限を設ける。
const MAX_CACHED_ORIGINS = 16;
const authHandlers = new Map<string, RouteHandler>();

function authHandlerFor(req: Request): RouteHandler {
  const resourceUrl = mcpResourceUrl(req);
  let authHandler = authHandlers.get(resourceUrl);
  if (!authHandler) {
    if (authHandlers.size >= MAX_CACHED_ORIGINS) authHandlers.clear();
    authHandler = clerkInstrumentHandler(handler, {
      ...mcpAuthOptions,
      resourceUrl,
      // Clerk への MCP 利用状況の送信(1.2 から既定で有効)はしない。
      reporting: false,
    });
    authHandlers.set(resourceUrl, authHandler);
  }
  return authHandler;
}

function route(req: Request) {
  return authHandlerFor(req)(req);
}

export { route as DELETE, route as GET, route as POST };
