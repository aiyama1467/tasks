import { getCategories } from "@/usecases/backlog";
import { ToolError } from "./util";

type Category = Awaited<ReturnType<typeof getCategories>>[number];

/**
 * ツール引数の categoryId / category(カテゴリ名)から categoryId を決める。
 * どちらも未指定なら undefined。存在しない場合は一覧付きの ToolError を投げる。
 * categories は全ユーザー共通のマスタなので userId でのスコープは不要。
 */
export async function resolveCategoryId(
  args: { categoryId?: string; category?: string },
  categories?: Category[],
): Promise<string | undefined> {
  if (args.categoryId === undefined && args.category === undefined) return undefined;
  if (args.categoryId !== undefined && args.category !== undefined) {
    throw new ToolError('Specify either "categoryId" or "category", not both.');
  }

  const all = categories ?? (await getCategories());
  const available = all.map((c) => c.name).join(", ");

  if (args.categoryId !== undefined) {
    const found = all.find((c) => c.id === args.categoryId);
    if (!found) {
      throw new ToolError(
        `Category id "${args.categoryId}" not found. Available categories: ${available}. ` +
          "Use list_backlog_categories to get ids.",
      );
    }
    return found.id;
  }

  const name = (args.category ?? "").trim().toLowerCase();
  const found = all.find((c) => c.name.trim().toLowerCase() === name);
  if (!found) {
    throw new ToolError(
      `Category "${args.category}" not found. Available categories: ${available}.`,
    );
  }
  return found.id;
}
