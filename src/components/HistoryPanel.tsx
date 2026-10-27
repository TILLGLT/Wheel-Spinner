import { SpinHistoryItem } from "@/hooks/useWheelState";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, Trash2 } from "lucide-react";

interface HistoryPanelProps {
  history: SpinHistoryItem[];
  onClear: () => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function HistoryPanel({ history, onClear }: HistoryPanelProps) {
  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-muted-foreground" />
          <span className="font-semibold text-sm">Spin History</span>
          <span className="text-xs text-muted-foreground">({history.length})</span>
        </div>
        {history.length > 0 && (
          <Button size="sm" variant="ghost" onClick={onClear} className="h-7 px-2 text-xs text-destructive" data-testid="button-clear-history">
            <Trash2 size={12} className="mr-1" />
            Clear
          </Button>
        )}
      </div>

      <ScrollArea className="flex-1">
        {history.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground" data-testid="empty-history">
            No spins yet. Spin the wheel to see results here.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 pr-2">
            {history.map((item, idx) => (
              <div
                key={item.timestamp}
                className="flex items-center justify-between p-2.5 rounded-lg border bg-card"
                data-testid={`history-item-${idx}`}
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-semibold truncate">{item.winner}</span>
                  <span className="text-xs text-muted-foreground">{item.entryCount} entries</span>
                </div>
                <span className="text-xs text-muted-foreground shrink-0 ml-2">{formatTime(item.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
