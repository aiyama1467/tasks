import { metadataCorsHandler, protectedResourceMetadataHandler } from "@clerk/mcp-tools/next";
import { mcpAuthOptions } from "@/lib/mcp/auth";

// Protected Resource Metadata (RFC 9728): MCP クライアント(Claude)が
// 認可サーバ = Clerk を発見するための well-known エンドポイント。
// RFC 9728 §3 に従い、/api/mcp のメタデータはこのパスに置く(401 の resource_metadata もここを指す)。
// resourceUrl を渡さないと resource はこのパスから導出され、<origin>/api/mcp になる。
const handler = protectedResourceMetadataHandler(mcpAuthOptions);
const corsHandler = metadataCorsHandler();

export { corsHandler as OPTIONS, handler as GET };
