import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Download, Upload, Link, Check, Lock, Loader2 } from "lucide-react";
import { useIsPro } from "@/contexts/TierContext";

interface ShareExportPanelProps {
  onExport: () => void;
  onImport: (file: File) => void;
  getShareUrl: () => Promise<string>;
  onOpenUpgrade: () => void;
}

export function ShareExportPanel({ onExport, onImport, getShareUrl, onOpenUpgrade }: ShareExportPanelProps) {
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const isPro = useIsPro();

  const handleCopy = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const url = await getShareUrl();
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        prompt("Copy this link:", url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Could not generate share link. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
      e.target.value = "";
    }
  };

  if (!isPro) {
    return (
      <div className="flex flex-col gap-4 py-1">
        <div
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50 dark:bg-amber-950/20 p-6 text-center cursor-pointer"
          onClick={onOpenUpgrade}
          data-testid="share-upgrade-prompt"
        >
          <Lock size={24} className="text-amber-500" />
          <div>
            <p className="font-semibold text-sm">Export, Import & Share</p>
            <p className="text-xs text-muted-foreground mt-1">Upgrade to Pro to download your wheel, import configs, and share links.</p>
          </div>
          <Button size="sm" className="gap-1.5" data-testid="button-upgrade-share">
            <Lock size={12} />
            Upgrade to Pro
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-1">
      {/* Share */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Share Link</Label>
        <p className="text-xs text-muted-foreground">
          Generate a short link anyone can open to spin your wheel. They cannot edit it.
        </p>
        <Button
          onClick={handleCopy}
          disabled={generating}
          className={`w-full justify-start gap-2 ${copied ? "bg-green-600 hover:bg-green-700" : ""}`}
          data-testid="button-copy-share-link"
        >
          {generating ? <Loader2 size={14} className="animate-spin" /> : copied ? <Check size={14} /> : <Link size={14} />}
          {generating ? "Generating link…" : copied ? "Copied!" : "Copy Share Link"}
        </Button>
      </div>

      {/* Export */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Export</Label>
        <p className="text-xs text-muted-foreground">Download your wheel as a JSON file to back it up or move it between devices.</p>
        <Button variant="outline" onClick={onExport} className="w-full justify-start gap-2" data-testid="button-export">
          <Download size={14} />
          Download Wheel JSON
        </Button>
      </div>

      {/* Import */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Import</Label>
        <p className="text-xs text-muted-foreground">Load a previously exported wheel JSON file.</p>
        <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full justify-start gap-2" data-testid="button-import">
          <Upload size={14} />
          Import Wheel JSON
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          data-testid="input-import-file"
        />
      </div>
    </div>
  );
}
