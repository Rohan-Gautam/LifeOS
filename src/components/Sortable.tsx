import { useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
export function Sortable({
  id,
  children,
  done,
}: {
  id: string;
  children: React.ReactNode;
  done: boolean;
}) {
  const {
      transform: offset,
      setNodeRef,
      attributes,
      listeners,
    } = useDraggable({ id }),
    { setNodeRef: setDrop, isOver } = useDroppable({ id });

  return (
    <article
      ref={setDrop}
      className={"task row " + (done ? "done" : "")}
      style={{
        outline: isOver ? "1px solid var(--accent)" : "",
        transform: offset
          ? "translate(" + offset.x + "px," + offset.y + "px)"
          : "",
      }}
    >
      <button
        ref={setNodeRef}
        style={{ touchAction: "none", cursor: "grab" }}
        {...attributes}
        {...listeners}
        aria-label="Reorder task"
      >
        <GripVertical size={15} />
      </button>
      {children}
    </article>
  );
}
