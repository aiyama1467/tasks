import * as Sentry from "@sentry/nextjs";

/**
 * MCP ツール共通ヘルパ。
 * userId は必ず検証済みトークン(authInfo.extra.userId)から渡し、
 * ツール引数からは受け取らない(他ユーザーのデータを操作できないようにするため)。
 */

export type AuthCtx = { authInfo?: { extra?: { userId?: string } } };

export function ok(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function error(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

/**
 * 呼び出し側に見せてよいエラー。message はそのままクライアントに返る。
 * 入力の誤り(存在しないカテゴリ名など)を分かりやすく伝えるために使う。
 */
export class ToolError extends Error {}

// userId をトークンから取り出して注入する薄いラッパ。
// 各ツールは userId を引数から受け取らず、ここで渡されたものだけを使う。
export function withUser<A>(fn: (userId: string, args: A) => Promise<unknown>) {
  return async (args: A, { authInfo }: AuthCtx) => {
    const userId = authInfo?.extra?.userId;
    if (!userId) return error("Unauthorized: no user in token.");
    try {
      return ok(await fn(userId, args));
    } catch (e) {
      if (e instanceof ToolError) return error(e.message);
      // DB エラー等はクエリやパラメータ(userId を含む)が message に載るため、
      // クライアントには返さずサーバーログにだけ残す。
      console.error("[mcp] tool failed", e);
      Sentry.captureException(e);
      return error("Internal error while running the tool.");
    }
  };
}
