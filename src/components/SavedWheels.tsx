import { useState } from "react";
import { SavedWheel } from "@/hooks/useWheelState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Trash2, Save, FolderOpen, Cloud } from "lucide-react";
import { useIsPro } from "@/contexts/TierContext";

interface SavedWheelsProps {
  savedWheels: SavedWheel[];
  onSave: (name: string) => void;
  onLoad: (wheel: SavedWheel) => void;
  onDelete: (id: string) => void;
  currentName: string;
  onOpenUpgrade: () => void;
  activeWheelId: string | null;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function SavedWheels({ savedWheels, onSave, onLoad, onDelete, currentName, onOpenUpgrade, activeWheelId }: SavedWheelsProps) {
  const [saveName, setSaveName] = useState(currentName);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const isPro = useIsPro();

  const handleSave = () => {
    const name = saveName.trim() || currentName;
    onSave(name);
    setSaveName(name);
  };

  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex items-center gap-2 shrink-0">
        <Save size={14} className="text-muted-foreground" />
        <span className="font-semibold text-sm">Saved Wheels</span>
        <span className="text-xs text-muted-foreground">({savedWheels.length}/10)</span>
      </div>

      {/* Save current */}
      <div className="flex gap-2 shrink-0">
        <Input
          placeholder="Wheel name..."
          value={saveName}
          onChange={(e) => setSaveName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSave()}
          className="flex-1 text-sm"
          data-testid="input-save-name"
        />
        <Button onClick={handleSave} size="sm" disabled={savedWheels.length >= 10} data-testid="button-save-wheel">
          Save as new
        </Button>
      </div>
      {savedWheels.length >= 10 && (
        <p className="text-xs text-muted-foreground -mt-1">Max 10 saved wheels. Delete one to save more.</p>
      )}

      {/* Saved wheel list */}
      <ScrollArea className="flex-1">
        {savedWheels.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground" data-testid="empty-saved-wheels">
            No saved wheels yet. Save your current wheel above.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 pr-2">
            {savedWheels.map((wheel) => (
              <div
                key={wheel.id}
                className={`flex items-center justify-between p-2.5 rounded-lg border group ${
                  wheel.id === activeWheelId
                    ? "border-primary bg-primary/5 dark:bg-primary/10"
                    : "bg-card"
                }`}
                data-testid={`saved-wheel-${wheel.id}`}
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1 mr-2">
                  <span className="text-sm font-medium truncate">{wheel.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {wheel.entries.length} entries &middot; {formatDate(wheel.savedAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onLoad(wheel)}
                    className="h-7 px-2 text-xs"
                    data-testid={`button-load-saved-${wheel.id}`}
                  >
                    <FolderOpen size={12} className="mr-1" />
                    Load
                  </Button>
                  <button
                    onClick={() => setConfirmDeleteId(wheel.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1"
                    data-testid={`button-delete-saved-${wheel.id}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Free user cloud sync upsell */}
      {!isPro && (
        <button
          onClick={onOpenUpgrade}
          className="flex items-center gap-2 shrink-0 rounded-lg border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 px-3 py-2 text-left hover:bg-amber-100 dark:hover:bg-amber-950/30 transition-colors"
          data-testid="saved-sync-upsell"
        >
          <Cloud size={14} className="text-amber-500 shrink-0" />
          <span className="text-xs text-muted-foreground">
            Saved locally on this device.{" "}
            <span className="text-amber-600 dark:text-amber-400 font-medium">Upgrade to Pro</span>
            {" "}for cloud sync across all your devices.
          </span>
        </button>
      )}

      {/* Confirm delete */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent className="sm:max-w-xs" data-testid="confirm-delete-modal">
          <DialogHeader>
            <DialogTitle>Delete saved wheel?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This cannot be undone.</p>
          <div className="flex gap-2 mt-3">
            <Button
              variant="destructive"
              onClick={() => { if (confirmDeleteId) { onDelete(confirmDeleteId); setConfirmDeleteId(null); } }}
              className="flex-1"
              data-testid="button-confirm-delete"
            >
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)} className="flex-1" data-testid="button-cancel-delete">
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
