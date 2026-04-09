"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

type Lead = {
  id: string;
  name: string;
  company: string | null;
  status: string;
  source: string;
  assignedToUser: string | null;
  createdAt: string;
};

const COLUMNS = [
  { id: "new", title: "New" },
  { id: "contacted", title: "Contacted" },
  { id: "qualified", title: "Qualified" },
  { id: "converted", title: "Converted" },
  { id: "lost", title: "Lost" },
];

export function LeadsKanban({ onSelectLead }: { onSelectLead: (id: string) => void }) {
  const [items, setItems] = useState<Lead[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/crm/leads").then(res => res.json()).then(setItems);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;

    if (!over) return;

    const activeItem = items.find((item) => item.id === active.id);
    const overId = over.id as string;
    
    // Is over a column?
    const isOverColumn = COLUMNS.some(c => c.id === overId);
    
    if (activeItem) {
      if (isOverColumn) {
        if (activeItem.status !== overId) {
          updateLeadStatus(activeItem.id, overId);
          setItems(items.map(it => it.id === activeItem.id ? { ...it, status: overId } : it));
        }
      } else {
        const overItem = items.find((item) => item.id === overId);
        if (overItem && activeItem.status !== overItem.status) {
          updateLeadStatus(activeItem.id, overItem.status);
          setItems(items.map(it => it.id === activeItem.id ? { ...it, status: overItem.status } : it));
        }
      }
    }
  }

  async function updateLeadStatus(id: string, status: string) {
    await fetch(`/api/admin/crm/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  const getItemsByStatus = (status: string) => items.filter((item) => item.status === status);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 items-start w-full min-h-[600px]">
        {COLUMNS.map((col) => (
          <KanbanColumn key={col.id} column={col} items={getItemsByStatus(col.id)} onSelect={onSelectLead} />
        ))}
      </div>
      <DragOverlay>
        {activeId ? <LeadCard lead={items.find((item) => item.id === activeId)!} isOverlay onSelect={() => {}} /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({ column, items, onSelect }: { column: { id: string; title: string }, items: Lead[], onSelect: (id: string) => void }) {
  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-3 w-80 flex-shrink-0 flex flex-col">
      <div className="flex items-center justify-between mb-4 px-1">
        <h3 className="font-semibold text-gray-800 text-sm">{column.title}</h3>
        <span className="bg-gray-200 text-gray-500 text-xs font-medium px-2 py-0.5 rounded-full">{items.length}</span>
      </div>
      
      <div className="flex flex-col gap-2 min-h-[150px]">
        <SortableContext items={items.map(i => i.id)}>
          {items.map((item) => (
            <SortableLeadCard key={item.id} lead={item} onSelect={onSelect} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

function SortableLeadCard({ lead, onSelect }: { lead: Lead, onSelect: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lead.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <LeadCard lead={lead} listeners={listeners} isOverlay={false} onSelect={() => onSelect(lead.id)} />
    </div>
  );
}

function LeadCard({ lead, listeners, isOverlay, onSelect }: { lead: Lead, listeners?: any, isOverlay?: boolean, onSelect: () => void }) {
  return (
    <div className={cn("bg-white border rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow group flex items-start gap-2", isOverlay ? "border-blue-400 rotate-2 cursor-grabbing" : "border-gray-200 cursor-pointer")} onClick={isOverlay ? undefined : onSelect}>
      <div className="pt-0.5 cursor-grab text-gray-300 hover:text-gray-500" {...listeners}>
        <GripVertical className="w-4 h-4" />
      </div>
      <div className="flex-1">
        <p className="font-medium text-sm text-gray-900 leading-tight mb-1">{lead.company || lead.name}</p>
        <p className="text-xs text-gray-500 mb-2 truncate">{lead.name}</p>
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-semibold text-gray-400 tracking-wider">
            {lead.source}
          </span>
          {lead.assignedToUser && (
            <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium truncate max-w-[80px]">
              {lead.assignedToUser}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
