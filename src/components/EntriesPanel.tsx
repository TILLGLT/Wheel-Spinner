import { useState, useRef } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Plus, X, ClipboardList, CheckSquare, Square, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { WheelEntry } from "@/hooks/useWheelState";
import { useIsPro } from "@/contexts/TierContext";

const FREE_ENTRY_LIMIT = 6;

interface EntryRowProps {
  entry: WheelEntry;
  onUpdate: (id: string, text: string) => void;
  onRemove: (id: string) => void;
  onColorChange: (id: string, color: string | undefined) => void;
  selectMode: boolean;
  selected: boolean;
  onToggleSelect: (id: string) => void;
}

function EntryRow({ entry, onUpdate, onRemove, onColorChange, selectMode, selected, onToggleSelect }: EntryRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: entry.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(entry.text);

  const commitEdit = () => {
    const trimmed = val.trim();
    if (trimmed) onUpdate(entry.id, trimmed);
    else setVal(entry.text);
    setEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-start gap-2 p-2 rounded-lg border bg-card group hover:bg-accent/30 transition-colors ${selected ? "ring-2 ring-primary/50 bg-primary/5" : ""}`}
      data-testid={`entry-row-${entry.id}`}
    >
      {selectMode ? (
        <button
          onClick={() => onToggleSelect(entry.id)}
          className="shrink-0 mt-0.5 text-primary"
          data-testid={`checkbox-entry-${entry.id}`}
        >
          {selected ? <CheckSquare size={16} /> : <Square size={16} className="text-muted-foreground" />}
        </button>
      ) : (
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground p-1 shrink-0 mt-0.5"
          data-testid={`drag-handle-${entry.id}`}
        >
          <GripVertical size={14} />
        </button>
      )}

      {!selectMode && (
        <div className="relative shrink-0 mt-0.5">
          <input
            type="color"
            value={entry.colorOverride || "#6366f1"}
            onChange={(e) => onColorChange(entry.id, e.target.value)}
            className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent"
            title="Override segment color"
            data-testid={`color-input-${entry.id}`}
          />
        </div>
      )}

      {editing ? (
        <input
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitEdit();
            if (e.key === "Escape") { setVal(entry.text); setEditing(false); }
          }}
          className="flex-1 text-sm bg-transparent border-b border-primary outline-none py-0.5 min-w-0"
          data-testid={`input-entry-edit-${entry.id}`}
        />
      ) : (
        <span
          className="flex-1 text-sm break-words min-w-0 cursor-pointer"
          onClick={() => {
            if (selectMode) onToggleSelect(entry.id);
            else setEditing(true);
          }}
          title={selectMode ? undefined : "Click to edit"}
          data-testid={`text-entry-${entry.id}`}
        >
          {entry.text}
        </span>
      )}

      {!selectMode && (
        <>
          {entry.colorOverride && (
            <button
              onClick={() => onColorChange(entry.id, undefined)}
              className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5"
              title="Reset color"
              data-testid={`button-reset-color-${entry.id}`}
            >
              <X size={12} />
            </button>
          )}

          <button
            onClick={() => onRemove(entry.id)}
            className="text-muted-foreground hover:text-destructive transition-colors shrink-0 mt-0.5"
            title="Delete entry"
            data-testid={`button-remove-entry-${entry.id}`}
          >
            <Trash2 size={14} />
          </button>
        </>
      )}
    </div>
  );
}

interface EntriesPanelProps {
  entries: WheelEntry[];
  onAdd: (text: string) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, text: string) => void;
  onColorChange: (id: string, color: string | undefined) => void;
  onReorder: (entries: WheelEntry[]) => void;
  onClear: () => void;
  onShuffle: () => void;
  onRemoveDuplicates: () => void;
  onOpenTemplates: () => void;
  onOpenUpgrade: () => void;
}

export function EntriesPanel({
  entries,
  onAdd,
  onRemove,
  onUpdate,
  onColorChange,
  onReorder,
  onClear,
  onShuffle,
  onRemoveDuplicates,
  onOpenTemplates,
  onOpenUpgrade,
}: EntriesPanelProps) {
  const [newEntry, setNewEntry] = useState("");
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const isPro = useIsPro();

  const atLimit = !isPro && entries.length >= FREE_ENTRY_LIMIT;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleAdd = () => {
    const trimmed = newEntry.trim();
    if (!trimmed) return;
    if (atLimit) {
      onOpenUpgrade();
      return;
    }
    onAdd(trimmed);
    setNewEntry("");
    inputRef.current?.focus();
  };

  const handlePasteAdd = () => {
    const lines = pasteText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!isPro && entries.length + lines.length > FREE_ENTRY_LIMIT) {
      onOpenUpgrade();
      return;
    }
    lines.forEach((line) => onAdd(line));
    setPasteText("");
    setPasteMode(false);
  };

  const pasteCount = pasteText
    .split(/\n+/)
    .filter((l) => l.trim()).length;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = entries.findIndex((e) => e.id === active.id);
    const newIndex = entries.findIndex((e) => e.id === over.id);
    onReorder(arrayMove(entries, oldIndex, newIndex));
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === entries.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(entries.map((e) => e.id)));
    }
  };

  const deleteSelected = () => {
    selected.forEach((id) => onRemove(id));
    setSelected(new Set());
    setSelectMode(false);
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelected(new Set());
  };

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">Entries</span>
          <Badge variant="secondary" data-testid="badge-entry-count">{entries.length}</Badge>
          {!isPro && (
            <span className="text-xs text-muted-foreground">/ {FREE_ENTRY_LIMIT}</span>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={onOpenTemplates} data-testid="button-open-templates">
          Templates
        </Button>
      </div>

      {/* Free tier limit banner */}
      {atLimit && (
        <div
          className="flex items-center gap-2 p-2.5 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs cursor-pointer"
          onClick={onOpenUpgrade}
          data-testid="entry-limit-banner"
        >
          <Lock size={12} className="text-amber-600 shrink-0" />
          <span className="text-amber-800 dark:text-amber-300">
            Free limit reached (6 entries). <span className="underline font-medium">Upgrade to add more</span>
          </span>
        </div>
      )}

      {/* Add new entry */}
      <div className="flex gap-2 shrink-0">
        <Input
          ref={inputRef}
          placeholder={atLimit ? "Upgrade for more entries" : "Add an entry..."}
          value={newEntry}
          onChange={(e) => setNewEntry(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          className="flex-1 text-sm"
          data-testid="input-new-entry"
        />
        <Button
          onClick={handleAdd}
          size="sm"
          disabled={!newEntry.trim()}
          data-testid="button-add-entry"
        >
          {atLimit ? <Lock size={14} /> : <Plus size={14} />}
        </Button>
        <Button
          onClick={() => { setPasteMode((v) => !v); setPasteText(""); }}
          size="sm"
          variant={pasteMode ? "secondary" : "outline"}
          title="Paste a list"
          data-testid="button-toggle-paste"
        >
          <ClipboardList size={14} />
        </Button>
      </div>

      {/* Paste list area */}
      {pasteMode && (
        <div className="flex flex-col gap-2 shrink-0 p-3 rounded-lg border bg-muted/30">
          <p className="text-xs text-muted-foreground">One entry per line. Each line becomes its own entry — commas inside a line are kept as-is.</p>
          <textarea
            autoFocus
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={"Entry one\nEntry two\nEntry three"}
            rows={5}
            className="w-full text-sm rounded-md border bg-background px-3 py-2 resize-y outline-none focus:ring-1 focus:ring-ring"
            data-testid="textarea-paste-list"
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handlePasteAdd}
              disabled={!pasteText.trim()}
              className="flex-1"
              data-testid="button-add-paste-list"
            >
              {!isPro && entries.length + pasteCount > FREE_ENTRY_LIMIT
                ? <><Lock size={12} className="mr-1" />Upgrade to add {pasteCount}</>
                : <>Add {pasteCount} {pasteCount === 1 ? "entry" : "entries"}</>
              }
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setPasteMode(false); setPasteText(""); }} data-testid="button-cancel-paste">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Bulk actions */}
      {selectMode ? (
        <div className="flex flex-wrap gap-1.5 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={toggleSelectAll}
            className="text-xs h-7 px-2"
            data-testid="button-select-all"
          >
            {selected.size === entries.length ? "Deselect All" : "Select All"}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={deleteSelected}
            disabled={selected.size === 0}
            className="text-xs h-7 px-2"
            data-testid="button-delete-selected"
          >
            <Trash2 size={12} className="mr-1" />
            Delete {selected.size > 0 ? selected.size : ""}
          </Button>
          <Button size="sm" variant="ghost" onClick={exitSelectMode} className="text-xs h-7 px-2" data-testid="button-exit-select">
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5 shrink-0">
          <Button size="sm" variant="outline" onClick={onShuffle} disabled={entries.length < 2} className="text-xs h-7 px-2" data-testid="button-shuffle">
            Shuffle
          </Button>
          <Button size="sm" variant="outline" onClick={onRemoveDuplicates} disabled={entries.length < 2} className="text-xs h-7 px-2" data-testid="button-remove-duplicates">
            Remove Dupes
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelectMode(true)}
            disabled={entries.length === 0}
            className="text-xs h-7 px-2"
            data-testid="button-select-mode"
          >
            Select
          </Button>
          <Button size="sm" variant="outline" onClick={onClear} disabled={entries.length === 0} className="text-xs h-7 px-2 text-destructive hover:text-destructive" data-testid="button-clear-all">
            Clear All
          </Button>
        </div>
      )}

      {/* Entry list */}
      <ScrollArea className="flex-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={entries.map((e) => e.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-1.5 pr-2">
              {entries.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground" data-testid="empty-entries">
                  No entries yet. Add some above or load a template.
                </div>
              ) : (
                entries.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    onUpdate={onUpdate}
                    onRemove={onRemove}
                    onColorChange={onColorChange}
                    selectMode={selectMode}
                    selected={selected.has(entry.id)}
                    onToggleSelect={toggleSelect}
                  />
                ))
              )}
            </div>
          </SortableContext>
        </DndContext>
      </ScrollArea>
    </div>
  );
}
