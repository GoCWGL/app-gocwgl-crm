"use client";

import { ErrorState, Loading } from "@/components/ui";
import { useProjectTemplates } from "@/utils/hooks/useDelivery";

/** The checklist every build starts from (the Blueprint's three phases), so the team sees what it covers before starting. */
export function ChecklistPreview() {
  const query = useProjectTemplates();
  if (query.isPending) return <Loading inline text="Loading checklist…" />;
  if (query.isError) return <ErrorState error={query.error} inline onRetry={query.refetch} />;
  const checklist = query.data[0];
  if (!checklist) return null;

  return (
    <ol className="inset checklist-preview">
      {checklist.phases.map((p) => (
        <li key={p.name}>
          <span className="text-strong">
            {p.name} · {p.tasks.length} tasks
          </span>
          <span className="text-small">{p.tasks.join(" · ")}</span>
        </li>
      ))}
    </ol>
  );
}

/** The name a build gets when it isn't given one. */
export const useChecklistName = () => useProjectTemplates().data?.[0]?.name ?? "build";
