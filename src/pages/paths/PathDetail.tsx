import { lazy, Suspense, useCallback, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { API_ERROR_CODES, isApiError } from "@/api/envelope";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { LoadingState, QueryStatus } from "@/components/common/QueryStatus";
import CareerCard from "@/components/roadmap/CareerCard";
import CareerFaqs from "@/components/roadmap/CareerFaqs";
import CareerProjects from "@/components/roadmap/CareerProjects";
import GoalCard from "@/components/roadmap/GoalCard";
import NodeDrawer from "@/components/roadmap/NodeDrawer";
import RoadmapLegend from "@/components/roadmap/RoadmapLegend";
import RoadmapList from "@/components/roadmap/RoadmapList";
import { usePathSteps } from "@/hooks/usePathSteps";
import { hasCareerInfo } from "@/lib/career";
import { useRoadmap } from "@/hooks/useRoadmap";
import usePageTitle from "@/hooks/usePageTitle";
import { cn, formatTaka, plural } from "@/lib/utils";
import { useIsPro } from "@/queries/account";
import { usePath } from "@/queries/paths";
import { useShopStore } from "@/stores/shopStore";
import type { LearningPath } from "@/types/path";

// the graph library is only downloaded when the tree view is shown
const RoadmapCanvas = lazy(() => import("@/components/roadmap/RoadmapCanvas"));

type View = "tree" | "list";

/** Phones start on the list: a large graph is hard to use on a small screen. */
const initialView = (): View =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 639px)").matches
    ? "list"
    : "tree";

const ViewToggle = ({ view, onChange }: { view: View; onChange: (v: View) => void }) => (
  <div role="group" aria-label="Roadmap view" className="flex rounded-full border border-line bg-surface p-1">
    {(
      [
        ["tree", "account_tree", "Tree"],
        ["list", "list", "List"],
      ] as const
    ).map(([v, icon, label]) => (
      <button
        key={v}
        type="button"
        aria-pressed={view === v}
        onClick={() => onChange(v)}
        className={cn(
          "flex items-center gap-1.5 rounded-full border-0 px-3.5 py-1.75 text-[13px] font-extrabold transition-colors",
          view === v ? "bg-brand text-white" : "bg-transparent text-muted hover:text-ink"
        )}
      >
        <Icon name={icon} size={17} />
        {label}
      </button>
    ))}
  </div>
);

const PathView = ({ path }: { path: LearningPath }) => {
  const navigate = useNavigate();
  const { steps, done, next, toBuy, totalHours, freeCount } = usePathSteps(path);
  const roadmap = useRoadmap(path);
  const [view, setView] = useState<View>(initialView);
  // the open topic lives in the URL (?node=…), so it can be linked and Back closes it
  const [params, setParams] = useSearchParams();
  const openId = params.get("node");
  const openNode = path.nodes.find((n) => n.id === openId) ?? null;
  // opening pushes one history entry (moving between topics replaces it); closing goes back over it
  const opened = (useLocation().state as { drawer?: boolean } | null)?.drawer === true;
  const open = useCallback((id: string) => setParams({ node: id }, { replace: !!openId, state: { drawer: true } }), [setParams, openId]);
  const close = useCallback(() => {
    if (opened) void navigate(-1);
    else setParams({}, { replace: true });
  }, [opened, navigate, setParams]);
  const isPro = useIsPro() === true;
  const addToCart = useShopStore((s) => s.addToCart);
  const toBuyTotal = toBuy.reduce((sum, c) => sum + c.price, 0);
  const nextTo = next
    ? next.status === "not_started" && !next.course.free
      ? `/courses/${next.course.id}`
      : `/learn/${next.course.id}`
    : null;

  return (
    <>
      <HeroBand innerClassName="max-w-190 items-center text-center">
        <span
          className="flex h-16 w-16 items-center justify-center rounded-[20px] shadow-[0_14px_32px_rgba(0,0,0,.35)]"
          style={{ background: path.grad }}
        >
          <Icon name={path.icon} size={32} className="text-white" />
        </span>
        <span className="text-[12px] font-extrabold tracking-[0.12em] text-[#8FD8E8]">CAREER ROADMAP · {path.level.toUpperCase()}</span>
        <h1 className="m-0 font-display text-[clamp(30px,4.4vw,46px)] font-extrabold tracking-[-0.02em] text-white">{path.title}</h1>
        <p className="m-0 text-[15.5px] leading-relaxed text-[#C9DAEC]">{path.description}</p>
        <span className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] font-bold text-[#C9DAEC]">
          <span>{plural(roadmap.total, "topic")}</span>
          <span>{plural(steps.length, "course")}</span>
          <span>~{totalHours} hours</span>
          <span>{freeCount} free</span>
        </span>
      </HeroBand>

      <section className="bg-page px-4.5 pt-12 pb-22 sm:px-6">
        {/* above the career card, so it stays the first thing on the page */}
        <div className="mx-auto mb-4 max-w-310">
          <Link to="/paths" className="inline-flex w-max items-center gap-1 text-[13px] font-bold text-soft hover:text-brand">
            <Icon name="arrow_back" size={16} />
            All roadmaps
          </Link>
        </div>
        <div className="mx-auto mb-10 flex max-w-310 flex-col gap-5">
          {hasCareerInfo(path.career) && <CareerCard career={path.career} pathId={path.id} />}
          <GoalCard path={path} />
        </div>
        <div className="mx-auto grid max-w-310 grid-cols-1 items-start gap-8 min-[1001px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 font-display text-xl font-extrabold text-ink">The roadmap</h2>
              <ViewToggle view={view} onChange={setView} />
            </div>
            {view === "tree" ? (
              <Suspense fallback={<LoadingState className="h-[560px] rounded-3xl border border-line max-sm:h-[460px]" />}>
                <RoadmapCanvas path={path} states={roadmap.states} checklists={roadmap.checklists} onOpen={open} />
              </Suspense>
            ) : (
              <RoadmapList path={path} states={roadmap.states} checklists={roadmap.checklists} onOpen={open} />
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <RoadmapLegend />
              {view === "tree" && (
                <span className="text-[12px] font-semibold text-soft">Drag to move · use + and − (or pinch) to zoom · click a topic</span>
              )}
            </div>
          </div>

          <aside className="card flex flex-col gap-4.5 p-6 min-[1001px]:sticky min-[1001px]:top-24">
            <div className="flex flex-col gap-2">
              <span className="flex items-baseline justify-between">
                <span className="font-display text-[17px] font-extrabold text-ink">Your progress</span>
                <span className="text-[13px] font-extrabold text-brand">
                  {roadmap.done}/{roadmap.total} topics
                </span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-chip" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-[linear-gradient(90deg,#1B6FD0,#0E97B0)]"
                  style={{ width: `${roadmap.total ? (roadmap.done / roadmap.total) * 100 : 0}%` }}
                />
              </span>
            </div>

            {next && nextTo ? (
              <Link to={nextTo} className="btn btn-primary w-full rounded-[13px] px-5 py-3.5 text-center text-[14.5px] whitespace-normal">
                <Icon name="play_arrow" size={18} />
                {done === 0 && next.status === "not_started" ? "Start the roadmap" : "Continue"}: {next.course.title}
              </Link>
            ) : (
              <p className="m-0 rounded-xl bg-success/10 px-4 py-3 text-center text-[13.5px] font-extrabold text-success">
                Roadmap complete — well done! 🎉
              </p>
            )}

            {isPro ? (
              <p className="m-0 text-center text-[12.5px] font-bold text-muted">
                Every course in this roadmap is included in your Pro plan.
              </p>
            ) : toBuy.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  toBuy.forEach((c) => addToCart(c.id));
                  toast(`Added ${plural(toBuy.length, "course")} to your cart`, {
                    action: { label: "View cart", onClick: () => void navigate("/cart") },
                  });
                }}
                className="btn btn-outline w-full rounded-[13px] px-5 py-3.25 text-center text-[13.5px] whitespace-normal"
              >
                <Icon name="add_shopping_cart" size={17} />
                Add {plural(toBuy.length, "paid course")} to cart · {formatTaka(toBuyTotal)}
              </button>
            ) : null}

            <div className="flex flex-col gap-2.5 border-t border-line pt-4">
              <span className="text-[12px] font-extrabold tracking-[0.08em] text-soft">YOU&apos;LL BE ABLE TO</span>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {path.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2 text-[13.5px] leading-snug font-semibold text-muted">
                    <Icon name="check_circle" size={17} className="mt-px flex-none text-success" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
        {/* below the roadmap, so the skill tree stays near the top (F-016) */}
        {path.career && (path.career.projects.length > 0 || path.career.faqs.length > 0) && (
          <div className="mx-auto mt-10 flex max-w-310 flex-col gap-5">
            {path.career.projects.length > 0 && <CareerProjects projects={path.career.projects} />}
            {path.career.faqs.length > 0 && <CareerFaqs faqs={path.career.faqs} />}
          </div>
        )}
      </section>

      <NodeDrawer
        path={path}
        node={openNode}
        states={roadmap.states}
        facts={roadmap.facts}
        signedIn={roadmap.signedIn}
        onOpen={open}
        onClose={close}
      />
    </>
  );
};

/** /paths/:pathId — one career roadmap (F-008), shown as a skill tree since F-012. `?node=<id>` opens a topic. */
const PathDetail = () => {
  const { pathId = "" } = useParams();
  const path = usePath(pathId);
  usePageTitle(path.data ? `${path.data.title} roadmap` : "Career roadmap");
  if (isApiError(path.error) && path.error.code === API_ERROR_CODES.notFound) return <Navigate to="/paths" replace />;
  return <QueryStatus query={path}>{(p) => <PathView path={p} />}</QueryStatus>;
};

export default PathDetail;
