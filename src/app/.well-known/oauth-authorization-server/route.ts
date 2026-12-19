import { authorizationServerMetadataHandler, metadataCorsHandler } from "@clerk/mcp-tools/next";
import { mcpAuthOptions } from "@/lib/mcp/auth";

// 認可サーバメタデータ (RFC 8414)。多くの MCP クライアントは認可サーバを
// MCP サーバと同じ origin で探すため、ここで Clerk の各エンドポイント
// (authorize / token / register) を広告して橋渡しする。
const clerkHandler = authorizationServerMetadataHandler();

// Clerk は openid / public_metadata / offline_access などを scopes_supported に
// 含めるが、クライアント(Claude 等)はここから要求 scope を導出するため、
// DCR で登録したクライアントに付与されない scope を要求して invalid_scope に
// なる。このリソースで実際に使う scope だけに絞り、PRM 側と一致させる。
const ALLOWED_SCOPES = mcpAuthOptions.challengeScopes;

async function GET() {
  const res = await clerkHandler();
  // Clerk から取得できなかったときの 502 はそのまま返す(エラーをメタデータとして書き換えない)。
  if (!res.ok) return res;
  const metadata = (await res.json()) as Record<string, unknown>;
  metadata.scopes_supported = ALLOWED_SCOPES;
  // CORS / Cache-Control などのヘッダは Clerk のハンドラのものを引き継ぐ。
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  return Response.json(metadata, { status: res.status, headers });
}

const corsHandler = metadataCorsHandler();

export { corsHandler as OPTIONS, GET };
