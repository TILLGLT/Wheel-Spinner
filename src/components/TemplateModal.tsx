import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TEMPLATES, FREE_TEMPLATE_IDS } from "@/lib/templates";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import { useIsPro } from "@/contexts/TierContext";
import { useToast } from "@/hooks/use-toast";

const FREE_ENTRY_LIMIT = 6;

interface TemplateModalProps {
  open: boolean;
  onClose: () => void;
  onLoad: (entries: string[]) => void;
  hasExistingEntries: boolean;
  onOpenUpgrade: () => void;
}

export function TemplateModal({ open, onClose, onLoad, hasExistingEntries, onOpenUpgrade }: TemplateModalProps) {
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<string[] | null>(null);
  const isPro = useIsPro();
  const { toast } = useToast();

  const filtered = TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
  );

  const applyTierLimit = (entries: string[]): string[] => {
    if (isPro || entries.length <= FREE_ENTRY_LIMIT) return entries;
    toast({
      title: `Free tier: showing first ${FREE_ENTRY_LIMIT} entries`,
      description: "Upgrade to Pro to load all entries.",
    });
    return entries.slice(0, FREE_ENTRY_LIMIT);
  };

  const handleLoad = (entries: string[], isLocked: boolean) => {
    if (isLocked) {
      onClose();
      onOpenUpgrade();
      return;
    }
    const limited = applyTierLimit(entries);
    if (hasExistingEntries) {
      setPending(limited);
    } else {
      onLoad(limited);
      onClose();
    }
  };

  const confirmLoad = () => {
    if (pending) {
      onLoad(pending);
      setPending(null);
      onClose();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col" data-testid="template-modal">
          <DialogHeader>
            <DialogTitle>Load a Template</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mt-2"
            data-testid="input-template-search"
          />
          <ScrollArea className="flex-1 mt-3 pr-2">
            <div className="flex flex-col gap-2">
              {filtered.map((t) => {
                const isLocked = !isPro && !FREE_TEMPLATE_IDS.has(t.id);
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between p-3 rounded-lg border bg-card transition-colors ${isLocked ? "opacity-70" : "hover:bg-accent/50"}`}
                    data-testid={`template-item-${t.id}`}
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-sm">{t.name}</span>
                        {isLocked && <Lock size={12} className="text-amber-500 shrink-0" />}
                        {!isLocked && t.free && (
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">Free</Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{t.description}</div>
                      <Badge variant="secondary" className="mt-1 text-xs">{t.entries.length} entries</Badge>
                    </div>
                    <Button
                      size="sm"
                      variant={isLocked ? "outline" : "default"}
                      onClick={() => handleLoad(t.entries, isLocked)}
                      data-testid={`button-load-template-${t.id}`}
                      className={isLocked ? "gap-1" : ""}
                    >
                      {isLocked ? <><Lock size={12} /> Pro</> : "Load"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Confirm replace dialog */}
      <Dialog open={!!pending} onOpenChange={() => setPending(null)}>
        <DialogContent className="sm:max-w-sm" data-testid="confirm-template-modal">
          <DialogHeader>
            <DialogTitle>Replace existing entries?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will replace all your current entries with the template. This cannot be undone.
          </p>
          <div className="flex gap-2 mt-4">
            <Button onClick={confirmLoad} className="flex-1" data-testid="button-confirm-load">
              Yes, replace
            </Button>
            <Button variant="outline" onClick={() => setPending(null)} className="flex-1" data-testid="button-cancel-load">
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
