import { useState } from "react";
import { toast } from "sonner";
import DataTable, { type Column } from "@/components/admin/DataTable";
import TypeToConfirmDialog from "@/components/admin/dialogs/TypeToConfirmDialog";
import EmptyState from "@/components/admin/EmptyState";
import { SearchFilter, SelectFilter } from "@/components/admin/Filters";
import { StatStrip } from "@/components/admin/KpiStrip";
import AdminPage, { HeaderButton } from "@/components/admin/PageHeader";
import { AdminCard, Name } from "@/components/admin/Panel";
import Pill from "@/components/admin/Pill";
import { RowAction, RowActions } from "@/components/admin/RowActions";
import { QueryStatus } from "@/components/common/QueryStatus";
import { SECTION_META } from "@/constants/admin";
import usePageTitle from "@/hooks/usePageTitle";
import { matches } from "@/lib/admin";
import { timeAgoGB } from "@/lib/dates";
import { plural } from "@/lib/utils";
import { useAdminPaths, useDeletePath } from "@/queries/admin";
import type { AdminPathRow } from "@/types/admin";
import type { RoadmapStatus } from "@/types/path";

const meta = SECTION_META.roadmaps;

const COLUMNS: Column<AdminPathRow>[] = [
  {
    key: "title",
    header: "Roadmap",
    sort: (p) => p.title,
    render: (p) => <Name title={p.title} sub={`${p.level} • ${plural(p.topics, "topic")}`} />,
  },
  { key: "links", header: "Prerequisites", sort: (p) => p.links, render: (p) => plural(p.links, "link") },
  { key: "courses", header: "Courses", sort: (p) => p.courses, render: (p) => p.courses },
  { key: "learners", header: "Learners", sort: (p) => p.learners, render: (p) => p.learners.toLocaleString("en-IN") },
  { key: "status", header: "Status", sort: (p) => p.status, render: (p) => <Pill status={p.status} /> },
  { key: "updated", header: "Updated", sort: (p) => p.updatedAt, render: (p) => timeAgoGB(p.updatedAt) },
];

/** /admin/roadmaps — every roadmap, drafts included (F-012). */
const AdminRoadmaps = () => {
  usePageTitle("Admin · Roadmaps");
  const query = useAdminPaths();
  const remove = useDeletePath();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | RoadmapStatus>("all");
  const [deleting, setDeleting] = useState<AdminPathRow | null>(null);
  const rows = (query.data?.rows ?? []).filter((p) => (status === "all" || p.status === status) && matches(q, p.title));

  return (
    <AdminPage
      crumbs={[{ label: meta.crumb }]}
      eyebrow={meta.eyebrow}
      title={meta.title}
      desc={meta.desc}
      search={{ value: q, onChange: setQ }}
      actions={
        <HeaderButton primary to="/admin/roadmaps/new">
          + New roadmap
        </HeaderButton>
      }
    >
      <QueryStatus query={query}>
        {(data) => (
          <>
            <StatStrip stats={data.stats} />
            <AdminCard
              title={meta.cardTitle}
              right={
                <div className="flex flex-wrap gap-2">
                  <SelectFilter
                    label="Filter by status"
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: "all", label: "All statuses" },
                      { value: "published", label: "Published" },
                      { value: "draft", label: "Draft" },
                    ]}
                  />
                  <SearchFilter placeholder={meta.filter} value={q} onChange={setQ} />
                </div>
              }
            >
              <DataTable
                label="Roadmaps"
                columns={COLUMNS}
                rows={rows}
                initialSort={{ key: "updated", dir: "desc" }}
                min={760}
                empty={
                  data.rows.length === 0 ? (
                    <EmptyState
                      icon="account_tree"
                      title="No roadmaps yet"
                      action={
                        <HeaderButton primary to="/admin/roadmaps/new">
                          + New roadmap
                        </HeaderButton>
                      }
                    >
                      Build your first roadmap; it stays a draft until you publish it.
                    </EmptyState>
                  ) : undefined
                }
                actions={(p) => (
                  <RowActions>
                    {p.status === "published" && <RowAction icon="visibility" label={`View ${p.title}`} to={`/paths/${p.id}`} />}
                    <RowAction icon="edit" label={`Edit ${p.title}`} to={`/admin/roadmaps/${p.id}/edit`} />
                    <RowAction icon="delete" label={`Delete ${p.title}`} danger onClick={() => setDeleting(p)} />
                  </RowActions>
                )}
              />
            </AdminCard>
          </>
        )}
      </QueryStatus>

      <TypeToConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this roadmap?"
        description="This permanently removes the roadmap, its topics and every learner's progress on it. This can't be undone."
        confirmText={deleting?.title ?? ""}
        submitLabel="Delete roadmap"
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() => {
          if (!deleting) return;
          remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success(`“${deleting.title}” was deleted`);
              setDeleting(null);
            },
          });
        }}
      />
    </AdminPage>
  );
};

export default AdminRoadmaps;
