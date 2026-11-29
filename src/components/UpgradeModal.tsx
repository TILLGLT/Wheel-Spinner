import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTier } from "@/contexts/TierContext";
import { Sparkles, Lock, Star, Zap } from "lucide-react";

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
}

export function UpgradeModal({ open, onClose }: UpgradeModalProps) {
  const { triggerCheckout } = useTier();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);
    const result = await triggerCheckout();
    if (result.error) { setError(result.error); setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm" data-testid="upgrade-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles size={18} className="text-amber-500" />
            Upgrade to Pro
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Unlock unlimited entries, all templates, full style customization, and save/share features.
          </p>

          <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2"><Zap size={16} className="text-primary" /><span className="font-semibold text-sm">Wheel Spinner Pro</span></div>
            <p className="text-xs text-muted-foreground">Premium checkout is being updated. The free spinner remains available while secure purchases are paused.</p>
          </div>

          <ul className="text-sm text-muted-foreground flex flex-col gap-1.5">
            {[
              "Unlimited wheel entries",
              "All templates (16 total)",
              "Custom color palettes & fonts",
              "Save up to 10 wheels",
              "Export, import & share",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {f}
              </li>
            ))}
          </ul>

          {error && (
            <p className="text-xs text-destructive">{error}</p>
          )}

          <Button
            disabled
            aria-disabled="true"
            className="w-full gap-2"
            data-testid="button-upgrade"
          >
            <Lock size={14} />
            Premium purchases temporarily unavailable
          </Button>
          <Button variant="ghost" onClick={onClose} className="w-full text-xs" data-testid="button-upgrade-cancel">
            Maybe later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
