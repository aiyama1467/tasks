import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { subtasks, tasks } from "@/db/schema";
import { getProjectById } from "@/usecases/projects";

type TaskFilters = { status?: string; priority?: string };

function buildTaskConditions(userId: string, filters?: TaskFilters) {
  const conditions = [eq(tasks.userId, userId)];
  // status 未指定/"active" は完了を除いた未完了タスクを表示する。"all" は全件。
  if (!filters?.status || filters.status === "active") {
    conditions.push(ne(tasks.status, "done"));
  } else if (filters.status !== "all") {
    conditions.push(eq(tasks.status, filters.status));
  }
  if (filters?.priority && filters.priority !== "all") {
    conditions.push(eq(tasks.priority, filters.priority));
  }
  return and(...conditions);
}

/**
 * タスク一覧を返す。page を省略すると条件に合う全件を返す(タスク一覧画面の既定の動き)。
 * 並び順は status → createdAt(新しい順) → id で固定し、ページをまたいでも順番が変わらないようにしている。
 */
export async function getTasks(
  userId: string,
  filters?: TaskFilters,
  page?: { limit?: number; offset?: number },
) {
  return db.query.tasks.findMany({
    where: buildTaskConditions(userId, filters),
    with: {
      project: { columns: { name: true } },
      subtasks: {
        where: eq(subtasks.userId, userId),
        columns: { id: true, title: true, completed: true, position: true },
      },
    },
    orderBy: [asc(tasks.status), desc(tasks.createdAt), asc(tasks.id)],
    limit: page?.limit,
    offset: page?.offset,
  });
}

/** getTasks と同じ条件に合うタスクの件数を返す。 */
export async function countTasks(userId: string, filters?: TaskFilters) {
  const [row] = await db
    .select({ value: count() })
    .from(tasks)
    .where(buildTaskConditions(userId, filters));
  return row?.value ?? 0;
}

export async function getTasksByProject(
  userId: string,
  projectId: string,
  filters?: { status?: string; priority?: string },
) {
  const conditions = [eq(tasks.userId, userId), eq(tasks.projectId, projectId)];
  // status 未指定/"active" は完了を除いた未完了タスクを表示する。"all" は全件。
  if (!filters?.status || filters.status === "active") {
    conditions.push(ne(tasks.status, "done"));
  } else if (filters.status !== "all") {
    conditions.push(eq(tasks.status, filters.status));
  }
  if (filters?.priority && filters.priority !== "all") {
    conditions.push(eq(tasks.priority, filters.priority));
  }

  return db.query.tasks.findMany({
    where: and(...conditions),
    with: {
      project: { columns: { name: true } },
      subtasks: {
        where: eq(subtasks.userId, userId),
        columns: { id: true, title: true, completed: true, position: true },
      },
    },
    orderBy: (tasks, { asc, desc }) => [asc(tasks.status), desc(tasks.createdAt)],
  });
}

export async function getTaskById(userId: string, id: string) {
  return db.query.tasks.findFirst({
    where: and(eq(tasks.id, id), eq(tasks.userId, userId)),
    with: {
      project: { columns: { name: true } },
      subtasks: {
        where: eq(subtasks.userId, userId),
        columns: { id: true, title: true, completed: true, position: true },
      },
    },
  });
}

type TaskRow = Awaited<ReturnType<typeof getTasks>>[number];

export function mapTaskRow(t: TaskRow) {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    projectId: t.projectId,
    project: t.project ? { name: t.project.name } : null,
    subtasks: t.subtasks.toSorted((a, b) => a.position - b.position),
    subtaskCount:
      t.subtasks.length > 0
        ? {
            total: t.subtasks.length,
            completed: t.subtasks.filter((s) => s.completed).length,
          }
        : undefined,
  };
}

// projectId が指定された場合、そのプロジェクトが本人のものかを確認する。
// 他ユーザーのプロジェクトに紐づけると with: { project } 経由で名前が読めてしまうため。
async function assertProjectOwned(userId: string, projectId: string | null | undefined) {
  if (!projectId) return;
  const project = await getProjectById(userId, projectId);
  if (!project) throw new Error("Project not found");
}

export async function createTask(
  userId: string,
  data: {
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string;
    projectId?: string;
  },
) {
  await assertProjectOwned(userId, data.projectId);
  const [created] = await db
    .insert(tasks)
    .values({
      userId,
      title: data.title,
      description: data.description || null,
      status: data.status || "todo",
      priority: data.priority || "medium",
      dueDate: data.dueDate || null,
      projectId: data.projectId || null,
    })
    .returning({ id: tasks.id });
  return created;
}

export async function updateTask(
  userId: string,
  id: string,
  data: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    dueDate?: string | null;
    projectId?: string | null;
  },
) {
  await assertProjectOwned(userId, data.projectId);
  await db
    .update(tasks)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
}

export async function deleteTask(userId: string, id: string) {
  await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
}
