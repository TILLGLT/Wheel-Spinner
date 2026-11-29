import { useState, useEffect } from "react";
import { Moon, Sun, Menu, X, CreditCard, Sparkles } from "lucide-react";
import { Wheel } from "@/components/Wheel";
import { EntriesPanel } from "@/components/EntriesPanel";
import { StylePanel } from "@/components/StylePanel";
import { HistoryPanel } from "@/components/HistoryPanel";
import { SavedWheels } from "@/components/SavedWheels";
import { ShareExportPanel } from "@/components/ShareExportPanel";
import { WinnerModal } from "@/components/WinnerModal";
import { TemplateModal } from "@/components/TemplateModal";
import { UpgradeModal } from "@/components/UpgradeModal";
import { useWheelState } from "@/hooks/useWheelState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTier, useIsPro } from "@/contexts/TierContext";

type TabId = "entries" | "style" | "history" | "saved" | "share";

export default function SpinnerPage() {
  const state = useWheelState();
  const { toast } = useToast();
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [activeTab, setActiveTab] = useState<TabId>("entries");
  const { upgradeModalOpen, openUpgradeModal, closeUpgradeModal, refreshTier, triggerBillingPortal } = useTier();
  const isPro = useIsPro();
  const [billingLoading, setBillingLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("session_id")) {
      setTimeout(() => refreshTier().then((tier) => { if (tier === "pro") toast({ title: "You're now Pro!", description: "All Pro features are unlocked on this device." }); }), 250);
    }
  }, []);

  const handleSpinComplete = (w: string) => {
    setWinner(w);
    state.addToHistory(w);
  };

  const handleRemoveWinner = () => {
    if (winner) {
      state.removeWinner(winner);
      toast({ title: `"${winner}" removed from wheel` });
    }
    setWinner(null);
  };

  const handleSave = async (name: string) => {
    const result = await state.saveCurrentWheel(name);
    if (result.ok) {
      toast({ title: "Wheel saved!" });
    } else {
      toast({ title: "Could not save wheel", description: result.error, variant: "destructive" });
    }
  };

  const handleImport = (file: File) => {
    state.importWheel(file);
    toast({ title: "Wheel imported!" });
  };

  const handleExport = () => {
    state.exportWheel();
    toast({ title: "Wheel downloaded!" });
  };

  if (state.isLoadingShared) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground animate-pulse">Loading wheel…</p>
      </div>
    );
  }

  if (state.isSharedView) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-foreground items-center justify-center gap-6 p-6">
        <p className="text-sm font-semibold text-muted-foreground tracking-wide uppercase">{state.wheelName}</p>
        <Wheel
          entries={state.entries}
          styles={state.styles}
          onSpinComplete={(w) => setWinner(w)}
          isSpinning={isSpinning}
          setIsSpinning={setIsSpinning}
        />
        <WinnerModal
          winner={winner}
          onClose={() => setWinner(null)}
          onRemoveWinner={() => setWinner(null)}
          onSpinAgain={() => setWinner(null)}
          winnerTitle={state.styles.winnerTitle}
        />
        <a
          href={window.location.origin + window.location.pathname}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
        >
          Create your own wheel
        </a>
        <Toaster />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] min-h-[420px] bg-background text-foreground overflow-hidden">
      {/* Header */}
      <header className="flex items-center gap-2 sm:gap-3 px-2 sm:px-4 py-2 sm:py-3 border-b bg-card/80 backdrop-blur-sm shrink-0">
        <Button
          variant="ghost"
          size="sm"
          className="p-1.5 h-8 w-8"
          onClick={() => setSidebarOpen((v) => !v)}
          data-testid="button-toggle-sidebar"
        >
          {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
        </Button>

        <a href="https://totallyinlove.org" className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground underline underline-offset-4" aria-label="Return to Totally In Love">← T-I-L</a>

        <input
          type="text"
          value={state.wheelName}
          onChange={(e) => state.setWheelName(e.target.value)}
          className="text-sm sm:text-lg font-bold bg-transparent border-none outline-none flex-1 min-w-0 truncate placeholder-muted-foreground focus:ring-0"
          placeholder="My Wheel"
          data-testid="input-wheel-name"
        />

        {state.activeWheelId && (
          <span
            className={`text-xs shrink-0 transition-colors ${
              state.saveStatus === "saving"
                ? "text-muted-foreground"
                : state.saveStatus === "error"
                  ? "text-destructive"
                  : "text-green-600 dark:text-green-400"
            }`}
            data-testid="save-status-indicator"
          >
            {state.saveStatus === "saving"
              ? "Saving…"
              : state.saveStatus === "error"
                ? "Not saved"
                : "Saved"}
          </span>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-muted-foreground hidden sm:block">
            {state.entries.length} entries
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="p-1.5 h-8 w-8"
            onClick={() => state.updateStyle("darkMode", !state.styles.darkMode)}
            data-testid="button-toggle-dark-mode"
          >
            {state.styles.darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </Button>

          {isPro ? (
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs gap-1.5" onClick={async()=>{setBillingLoading(true);const r=await triggerBillingPortal();setBillingLoading(false);if(r.error)toast({title:"Could not open billing portal",description:r.error,variant:"destructive"});}} disabled={billingLoading}>
              <CreditCard size={14} /> {billingLoading ? "Loading…" : "Pro · Billing"}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs gap-1.5" onClick={openUpgradeModal}>
              <Sparkles size={14} /> Upgrade
            </Button>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        {sidebarOpen && (
          <aside className="w-full md:w-[320px] shrink-0 flex flex-col border-r bg-card overflow-hidden">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabId)} className="flex flex-col h-full">
              <div className="px-3 pt-3 shrink-0">
                <TabsList className="w-full grid grid-cols-5 h-8">
                  <TabsTrigger value="entries" className="text-xs px-1" data-testid="tab-entries">Entries</TabsTrigger>
                  <TabsTrigger value="style" className="text-xs px-1" data-testid="tab-style">Style</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs px-1" data-testid="tab-history">History</TabsTrigger>
                  <TabsTrigger value="saved" className="text-xs px-1" data-testid="tab-saved">Saved</TabsTrigger>
                  <TabsTrigger value="share" className="text-xs px-1" data-testid="tab-share">Share</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="entries" className="flex-1 overflow-hidden mt-0 px-3 pb-3 pt-3">
                <EntriesPanel
                  entries={state.entries}
                  onAdd={state.addEntry}
                  onRemove={state.removeEntry}
                  onUpdate={state.updateEntry}
                  onColorChange={state.updateEntryColor}
                  onReorder={state.reorderEntries}
                  onClear={state.clearEntries}
                  onShuffle={state.shuffleEntries}
                  onRemoveDuplicates={state.removeDuplicates}
                  onOpenTemplates={() => setShowTemplates(true)}
                  onOpenUpgrade={openUpgradeModal}
                />
              </TabsContent>

              <TabsContent value="style" className="flex-1 overflow-hidden mt-0 px-3 pb-3 pt-3">
                <ScrollArea className="h-full">
                  <StylePanel styles={state.styles} onUpdate={state.updateStyle} onOpenUpgrade={openUpgradeModal} />
                </ScrollArea>
              </TabsContent>

              <TabsContent value="history" className="flex-1 overflow-hidden mt-0 px-3 pb-3 pt-3">
                <HistoryPanel history={state.history} onClear={state.clearHistory} />
              </TabsContent>

              <TabsContent value="saved" className="flex-1 overflow-hidden mt-0 px-3 pb-3 pt-3">
                <SavedWheels
                  savedWheels={state.savedWheels}
                  onSave={handleSave}
                  onLoad={state.loadSavedWheel}
                  onDelete={state.deleteSavedWheel}
                  currentName={state.wheelName}
                  onOpenUpgrade={openUpgradeModal}
                  activeWheelId={state.activeWheelId}
                />
              </TabsContent>

              <TabsContent value="share" className="flex-1 overflow-hidden mt-0 px-3 pb-3 pt-3">
                <ScrollArea className="h-full">
                  <ShareExportPanel
                    onExport={handleExport}
                    onImport={handleImport}
                    getShareUrl={state.getShareUrl}
                    onOpenUpgrade={openUpgradeModal}
                  />
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </aside>
        )}

        {/* Main wheel area */}
        <main className={`${sidebarOpen ? "hidden md:flex" : "flex"} flex-1 min-w-0 items-center justify-center overflow-auto p-2 sm:p-6 bg-gradient-to-br from-background to-muted/20`}>
          <Wheel
            entries={state.entries}
            styles={state.styles}
            onSpinComplete={handleSpinComplete}
            isSpinning={isSpinning}
            setIsSpinning={setIsSpinning}
            onUpdateEntry={state.updateEntry}
            onUpdateStyle={state.updateStyle}
          />
        </main>
      </div>

      {/* Modals */}
      <WinnerModal
        winner={winner}
        onClose={() => setWinner(null)}
        onRemoveWinner={handleRemoveWinner}
        onSpinAgain={() => setWinner(null)}
        winnerTitle={state.styles.winnerTitle}
      />

      <TemplateModal
        open={showTemplates}
        onClose={() => setShowTemplates(false)}
        onLoad={state.loadTemplate}
        hasExistingEntries={state.entries.length > 0}
        onOpenUpgrade={openUpgradeModal}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={closeUpgradeModal}
      />

      <Toaster />
    </div>
  );
}
