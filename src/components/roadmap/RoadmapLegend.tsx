import Icon from "@/components/common/Icon";
import { NODE_STATE, STATE_ORDER } from "./nodeState";

/** Colour key for the node states. */
const RoadmapLegend = () => (
  <ul aria-label="Legend" className="m-0 flex list-none flex-wrap gap-x-4.5 gap-y-2 p-0">
    {STATE_ORDER.map((s) => (
      <li key={s} className="flex items-center gap-1.5 text-[12.5px] font-bold text-muted">
        <Icon name={NODE_STATE[s].icon} size={17} className={NODE_STATE[s].icon_cls} />
        {NODE_STATE[s].label}
      </li>
    ))}
  </ul>
);

export default RoadmapLegend;
