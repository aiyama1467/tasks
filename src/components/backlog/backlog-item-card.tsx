"use client";

import { ExternalLink, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { deleteBacklogItem, updateBacklogItemStatus } from "@/app/(app)/backlog/actions";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LabelBadge } from "@/components/ui/label-badge";
import { BACKLOG_PRIORITY_OPTIONS } from "@/lib/constants";
import type { BacklogItemData } from "./backlog-item-form";
import { BacklogStatusSelect } from "./backlog-status-select";

interface BacklogItemCardProps {
  item: BacklogItemData;
  onEdit: (item: BacklogItemData) => void;
}

export function BacklogItemCard({ item, onEdit }: BacklogItemCardProps) {
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (newStatus: string | null) => {
    if (!newStatus) return;
    startTransition(() => {
      updateBacklogItemStatus(item.id, newStatus);
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      await deleteBacklogItem(item.id);
      toast.success("アイテムを削除しました");
    });
  };

  return (
    <Card className={isPending ? "opacity-50" : ""}>
      <CardContent className="flex items-start gap-3 p-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="min-w-0 text-left font-medium wrap-anywhere hover:underline focus:outline-none"
              >
                {item.title}
              </button>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground">
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(item)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  編集
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  削除
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {item.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 wrap-anywhere">
              {item.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <BacklogStatusSelect
              value={item.status}
              onValueChange={handleStatusChange}
              triggerClassName="h-7 w-24 text-xs"
            />

            <LabelBadge
              value={item.priority}
              options={BACKLOG_PRIORITY_OPTIONS}
              className="text-xs"
            />

            {item.rating && (
              <span className="flex items-center gap-0.5 text-xs text-yellow-600">
                <Star className="h-3 w-3 fill-current" />
                {item.rating}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
