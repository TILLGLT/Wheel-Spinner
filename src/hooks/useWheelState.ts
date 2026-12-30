import { useState, useEffect, useCallback, useRef } from "react";
import { encodeWheelToUrl, decodeWheelFromUrl } from "@/lib/wheelUtils";

export interface WheelEntry {
  id: string;
  text: string;
  colorOverride?: string;
}

export interface SpinHistoryItem {
  winner: string;
  timestamp: number;
  entryCount: number;
}

export interface SavedWheel {
  id: string;
  name: string;
  entries: WheelEntry[];
  styles: WheelStyles;
  savedAt: number;
}

export interface WheelStyles {
  paletteId: string;
  monoMode: boolean;
  monoColor: string;
  wheelShape: "circle" | "donut";
  borderStyle: "none" | "thin" | "thick";
  fontFamily: "sans" | "serif" | "mono" | "rounded";
  fontSize: "auto" | "sm" | "md" | "lg";
  labelOrientation: "radial" | "horizontal";
  wheelSize: "sm" | "md" | "lg";
  showCenter: boolean;
  darkMode: boolean;
  winnerTitle: string;
  outerRingLabel: string;
  customPaletteColors: string[];
  centerLabel: string;
  centerBg: string;
  centerTextColor: string;
}

const DEFAULT_STYLES: WheelStyles = {
  paletteId: "rainbow",
  monoMode: false,
  monoColor: "#6366f1",
  wheelShape: "circle",
  borderStyle: "thin",
  fontFamily: "sans",
  fontSize: "auto",
  labelOrientation: "radial",
  wheelSize: "md",
  showCenter: true,
  darkMode: false,
  winnerTitle: "We have a winner!",
  outerRingLabel: "",
  customPaletteColors: ["#FF6B6B", "#FF9F43", "#FECA57", "#48DBFB", "#FF9FF3", "#54A0FF", "#5F27CD", "#01CBC6"],
  centerLabel: "SPIN",
  centerBg: "#ffffff",
  centerTextColor: "#1a1a1a",
};

const DEFAULT_ENTRIES: WheelEntry[] = [
  { id: "1", text: "Option 1" },
  { id: "2", text: "Option 2" },
  { id: "3", text: "Option 3" },
  { id: "4", text: "Option 4" },
  { id: "5", text: "Option 5" },
  { id: "6", text: "Option 6" },
];

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem("wheel-state");
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveToStorage(state: object) {
  try {
    localStorage.setItem("wheel-state", JSON.stringify(state));
  } catch {}
}

function makeSnapshot(entries: WheelEntry[], styles: WheelStyles, wheelName: string): string {
  return JSON.stringify({ entries, styles, wheelName });
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export function useWheelState() {
  const [wheelName, setWheelName] = useState("My Wheel");
  const [entries, setEntries] = useState<WheelEntry[]>(DEFAULT_ENTRIES);
  const [styles, setStyles] = useState<WheelStyles>(DEFAULT_STYLES);
  const [history, setHistory] = useState<SpinHistoryItem[]>([]);
  const [savedWheels, setSavedWheels] = useState<SavedWheel[]>([]);
  const [activeWheelId, setActiveWheelId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const initialized = useRef(false);
  const loadedSnapshotRef = useRef<string | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeSavedAtRef = useRef<number>(0);
  const isSavingRef = useRef(false);
  const hasPendingEditsRef = useRef(false);
  const [isSharedView, setIsSharedView] = useState(false);
  const [isLoadingShared, setIsLoadingShared] = useState(false);
  // Persist only after the owner’s local state has been loaded; shared links are read-only.
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // Dependency-free sharing: wheel data is encoded in the URL hash
    const hash = window.location.hash.replace("#wheel=", "");
    if (hash && hash.length > 10) {
      const decoded = decodeWheelFromUrl(hash) as any;
      if (decoded?.entries) {
        setEntries(decoded.entries);
        setWheelName(decoded.wheelName || "Shared Wheel");
        if (decoded.styles) setStyles({ ...DEFAULT_STYLES, ...decoded.styles });
        setIsSharedView(true);
        return;
      }
    }

    const stored = loadFromStorage();
    if (stored) {
      if (stored.entries) setEntries(stored.entries);
      if (stored.wheelName) setWheelName(stored.wheelName);
      if (stored.styles) setStyles({ ...DEFAULT_STYLES, ...stored.styles });
      if (stored.history) setHistory(stored.history);
      if (stored.activeWheelId) {
        setActiveWheelId(stored.activeWheelId);
        if (stored.entries && stored.styles && stored.wheelName) {
          const mergedStyles = { ...DEFAULT_STYLES, ...stored.styles };
          loadedSnapshotRef.current = makeSnapshot(stored.entries, mergedStyles, stored.wheelName);
        }
      }
    }

    const savedRaw = localStorage.getItem("wheel-saved");
    if (savedRaw) {
      try {
        setSavedWheels(JSON.parse(savedRaw));
      } catch {}
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady || isSharedView) return;
    const state = { wheelName, entries, styles, history, activeWheelId };
    saveToStorage(state);
  }, [storageReady, isSharedView, wheelName, entries, styles, history, activeWheelId]);

  useEffect(() => {
    if (styles.darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [styles.darkMode]);

  useEffect(() => {
    if (!storageReady || isSharedView) return;
    localStorage.setItem("wheel-saved", JSON.stringify(savedWheels));
  }, [storageReady, isSharedView, savedWheels]);

  const performAutoSave = useCallback(async (
    id: string, currentEntries: WheelEntry[], currentStyles: WheelStyles, currentName: string,
  ) => {
    hasPendingEditsRef.current = false; isSavingRef.current = true; setSaveStatus("saving");
    const now = Date.now(); activeSavedAtRef.current = now;
    loadedSnapshotRef.current = makeSnapshot(currentEntries, currentStyles, currentName);
    setSavedWheels((prev) => prev.map((w) => w.id === id ? { ...w, entries: currentEntries, styles: currentStyles, name: currentName, savedAt: now } : w));
    isSavingRef.current = false; setSaveStatus("saved");
  }, []);

  useEffect(() => {
    if (!storageReady || isSharedView) return;
    if (!activeWheelId) return;

    const currentSnapshot = makeSnapshot(entries, styles, wheelName);
    if (loadedSnapshotRef.current === currentSnapshot) return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    hasPendingEditsRef.current = true;
    autoSaveTimerRef.current = setTimeout(() => {
      performAutoSave(activeWheelId, entries, styles, wheelName);
    }, 1000);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [storageReady, isSharedView, entries, styles, wheelName, activeWheelId, performAutoSave]);

  const addEntry = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setEntries((prev) => [...prev, { id: generateId(), text: trimmed }]);
  }, []);

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateEntry = useCallback((id: string, text: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, text } : e)));
  }, []);

  const updateEntryColor = useCallback((id: string, color: string | undefined) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, colorOverride: color } : e)));
  }, []);

  const reorderEntries = useCallback((newOrder: WheelEntry[]) => {
    setEntries(newOrder);
  }, []);

  const clearEntries = useCallback(() => {
    setEntries([]);
  }, []);

  const shuffleEntries = useCallback(() => {
    setEntries((prev) => [...prev].sort(() => Math.random() - 0.5));
  }, []);

  const removeDuplicates = useCallback(() => {
    setEntries((prev) => {
      const seen = new Set<string>();
      return prev.filter((e) => {
        const key = e.text.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });
  }, []);

  const loadTemplate = useCallback((templateEntries: string[]) => {
    setEntries(templateEntries.map((text) => ({ id: generateId(), text })));
  }, []);

  const addToHistory = useCallback((winner: string) => {
    setHistory((prev) => [
      { winner, timestamp: Date.now(), entryCount: entries.length },
      ...prev.slice(0, 19),
    ]);
  }, [entries.length]);

  const clearHistory = useCallback(() => setHistory([]), []);

  const removeWinner = useCallback((text: string) => {
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.text === text);
      if (idx === -1) return prev;
      return prev.filter((_, i) => i !== idx);
    });
  }, []);

  const saveCurrentWheel = useCallback(async (name: string): Promise<{ ok: boolean; error?: string }> => {
    const wheel: SavedWheel = { id: generateId(), name, entries: [...entries], styles: { ...styles }, savedAt: Date.now() };
    setSavedWheels((prev) => [wheel, ...prev].slice(0, 10));
    loadedSnapshotRef.current = makeSnapshot(wheel.entries, wheel.styles, wheel.name); activeSavedAtRef.current = wheel.savedAt;
    setActiveWheelId(wheel.id); setWheelName(wheel.name); setSaveStatus("saved"); return { ok: true };
  }, [entries, styles]);

  const loadSavedWheel = useCallback((wheel: SavedWheel) => {
    const mergedStyles = { ...DEFAULT_STYLES, ...wheel.styles };
    loadedSnapshotRef.current = makeSnapshot(wheel.entries, mergedStyles, wheel.name);
    activeSavedAtRef.current = wheel.savedAt;
    setEntries(wheel.entries);
    setStyles(mergedStyles);
    setWheelName(wheel.name);
    setActiveWheelId(wheel.id);
    setSaveStatus("saved");
  }, []);

  const deleteSavedWheel = useCallback(async (id: string) => {
    setSavedWheels((prev) => prev.filter((w) => w.id !== id));
    setActiveWheelId((prev) => { if (prev === id) { loadedSnapshotRef.current = null; activeSavedAtRef.current = 0; setSaveStatus("idle"); return null; } return prev; });
  }, []);

  const exportWheel = useCallback(() => {
    const config = { wheelName, entries, styles };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${wheelName.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [wheelName, entries, styles]);

  const importWheel = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target?.result as string);
        if (config.entries) setEntries(config.entries);
        if (config.wheelName) setWheelName(config.wheelName);
        if (config.styles) setStyles({ ...DEFAULT_STYLES, ...config.styles });
      } catch {
        alert("Invalid wheel file.");
      }
    };
    reader.readAsText(file);
  }, []);

  const getShareUrl = useCallback(async () => {
    const config = { wheelName, entries, styles };
    return `${window.location.origin}${window.location.pathname}#wheel=${encodeWheelToUrl(config)}`;
  }, [wheelName, entries, styles]);

  const updateStyle = useCallback(<K extends keyof WheelStyles>(key: K, value: WheelStyles[K]) => {
    setStyles((prev) => ({ ...prev, [key]: value }));
  }, []);

  return {
    wheelName, setWheelName,
    entries, addEntry, removeEntry, updateEntry, updateEntryColor, reorderEntries,
    clearEntries, shuffleEntries, removeDuplicates, loadTemplate, removeWinner,
    styles, updateStyle,
    history, addToHistory, clearHistory,
    savedWheels, saveCurrentWheel, loadSavedWheel, deleteSavedWheel,
    exportWheel, importWheel, getShareUrl,
    activeWheelId, saveStatus,
    isSharedView, isLoadingShared,
  };
}
