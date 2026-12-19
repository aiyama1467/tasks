import type { ProtectedResourceMetadataOptions } from "@clerk/mcp-tools/next";

/** MCP エンドポイントのパス(src/app/api/mcp/route.ts)。 */
export const MCP_PATH = "/api/mcp";

/**
 * MCP エンドポイントの URL。トークンの aud と Protected Resource Metadata の
 * resource はこの URL になる。本番・プレビュー・ローカルで origin が違うので、
 * 固定値ではなくリクエストの origin から作る(Vercel では req.url が公開 URL)。
 */
export function mcpResourceUrl(req: Request): string {
  return new URL(MCP_PATH, req.url).href;
}

/**
 * clerkInstrumentHandler と protectedResourceMetadataHandler に共通で渡すオプション。
 * resourceUrl はリクエストごとに変わるので呼び出し側で足す(そのため型は全項目が任意の
 * ProtectedResourceMetadataOptions で検査する)。
 */
export const mcpAuthOptions = {
  // クライアント(Claude 等)は 401 の scope と PRM の scopes_supported から要求 scope を
  // 決める。DCR で登録したクライアントに付与されない scope(openid など)を要求すると
  // invalid_scope になるので、このリソースで使う scope だけを広告する。
  // requiredScopes にすると全リクエストで必須になるので、広告だけの challengeScopes にする。
  challengeScopes: ["profile", "email"],
  // トークンなしでは initialize / tools/list も含めて何も受け付けない(0.5 系と同じ挙動)。
  discoverable: false,
} satisfies ProtectedResourceMetadataOptions;
