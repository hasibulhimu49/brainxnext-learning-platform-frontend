import {
  closestCenter,
  DndContext,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { flushSync } from "react-dom";
import { createContext, useContext, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Icon from "@/components/common/Icon";
import { cn } from "@/lib/utils";

/** The rows' ids in order, and how a row asks to be moved. */
const SortableListContext = createContext<{ ids: string[]; move: (from: number, to: number) => void }>({ ids: [], move: () => undefined });

/** The row under the pointer is the drop target; between rows, the nearest one. (Centre distance alone misjudges rows of very different heights.) */
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

/**
 * A vertical list whose rows can be put in a new order: drag a row's handle (mouse or touch),
 * or focus the handle and press the up / down arrow keys.
 * `ids` are the rows' ids in their current order; `onMove` gets the old and new index.
 */
export const SortableList = ({
  ids,
  itemName,
  onMove,
  children,
}: {
  ids: string[];
  /** what one row is called in screen-reader announcements, e.g. "Module" */
  itemName: string;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}) => {
  // a few pixels of movement before a drag starts, so a click on the handle doesn't lift the row
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [status, setStatus] = useState("");

  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || to >= ids.length) return;
    onMove(from, to);
    setStatus(`${itemName} moved to position ${to + 1} of ${ids.length}.`);
  };

  const position = (id: UniqueIdentifier) => `position ${ids.indexOf(String(id)) + 1} of ${ids.length}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${itemName} at ${position(active.id)}.`,
    onDragOver: ({ over }) => (over ? `${itemName} is over ${position(over.id)}.` : undefined),
    // the drop itself is announced by `status`
    onDragEnd: () => undefined,
    onDragCancel: () => `Reordering cancelled. ${itemName} returned to where it was.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  return (
    <SortableListContext.Provider value={{ ids, move }}>
      <DndContext
        sensors={sensors}
        collisionDetection={underPointer}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: "Press the up or down arrow key to move this item, or drag it." },
        }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {children}
        </SortableContext>
      </DndContext>
      <span role="status" className="sr-only">
        {status}
      </span>
    </SortableListContext.Provider>
  );
};

/** One row of a `SortableList`. `children` receives the drag handle to place inside the row. */
export const SortableRow = ({
  id,
  handleLabel,
  className,
  children,
}: {
  id: string;
  handleLabel: string;
  className?: string;
  children: (handle: ReactNode) => ReactNode;
}) => {
  const { ids, move } = useContext(SortableListContext);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handleRef = useRef<HTMLButtonElement | null>(null);

  // Arrow keys move the row one place. (The drag library's own keyboard mode picks the drop target
  // by geometry, which is unreliable when rows have very different heights, as modules do.)
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const index = ids.indexOf(id);
    // render the new order now: the browser drops focus when the row's DOM node is moved, so put it back
    flushSync(() => move(index, index + step));
    handleRef.current?.focus();
  };

  const handle = (
    <button
      type="button"
      ref={(node) => {
        handleRef.current = node;
        setActivatorNodeRef(node);
      }}
      title={`${handleLabel} (drag, or press ↑ ↓)`}
      aria-label={handleLabel}
      className="-mx-1 flex h-7.5 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg border-0 bg-transparent text-soft hover:text-ink active:cursor-grabbing"
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
    >
      <Icon name="drag_indicator" size={18} />
    </button>
  );
  return (
    <div
      ref={setNodeRef}
      // rows only travel up and down
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={cn(className, isDragging && "relative z-10 bg-surface shadow-[0_12px_32px_rgba(5,13,26,.18)]")}
    >
      {children(handle)}
    </div>
  );
};
