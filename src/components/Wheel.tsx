import { useEffect, useRef, useState, useCallback } from "react";
import { Pencil, X, Check } from "lucide-react";
import { WheelEntry, WheelStyles } from "@/hooks/useWheelState";
import {
  describeArc,
  describeDonutArc,
  getSegmentColors,
  getLabelPosition,
  getLabelAngle,
  easeOut,
} from "@/lib/wheelUtils";

interface WheelProps {
  entries: WheelEntry[];
  styles: WheelStyles;
  onSpinComplete: (winner: string) => void;
  isSpinning: boolean;
  setIsSpinning: (v: boolean) => void;
  onUpdateEntry?: (id: string, text: string) => void;
  onUpdateStyle?: <K extends keyof WheelStyles>(key: K, value: WheelStyles[K]) => void;
}

const FONT_FAMILIES: Record<string, string> = {
  sans: "'Inter', system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "'Courier New', Courier, monospace",
  rounded: "'Nunito', system-ui, sans-serif",
};

const SPIN_DURATION = 4500;

const CENTER_BG_SWATCHES = [
  "#ffffff", "#1a1a1a", "#ef4444", "#f97316", "#eab308",
  "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4",
];
const CENTER_TEXT_SWATCHES = [
  "#1a1a1a", "#ffffff", "#ef4444", "#f97316", "#eab308",
  "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4",
];
const QUICK_EMOJIS = [
  "🎉", "🎲", "⭐", "🔥", "💡", "🏆", "🎯", "🍀",
  "🚀", "💎", "❤️", "🎵", "🌟", "👑", "🎁", "⚡",
  "🌈", "🦁", "🐉", "🍕", "🎮", "🧠", "🤩", "✨",
];

interface CenterState {
  label: string;
  bg: string;
  textColor: string;
}

export function Wheel({ entries, styles, onSpinComplete, isSpinning, setIsSpinning, onUpdateEntry, onUpdateStyle }: WheelProps) {
  const rotationRef = useRef(0);
  const [displayRotation, setDisplayRotation] = useState(0);
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const startRotRef = useRef(0);
  const targetRotRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showEditor, setShowEditor] = useState(false);
  const [editDraft, setEditDraft] = useState<CenterState>({ label: "SPIN", bg: "#ffffff", textColor: "#1a1a1a" });
  const [segmentEditor, setSegmentEditor] = useState<{ id: string; text: string } | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  const getSizeParams = () => {
    const sizes = { sm: 280, md: 380, lg: 480 };
    return sizes[styles.wheelSize] ?? 380;
  };

  const diameter = getSizeParams();
  const cx = diameter / 2;
  const cy = diameter / 2;
  const r = diameter / 2 - 8;
  const innerR = styles.wheelShape === "donut" ? r * 0.42 : 0;

  // Hub radius — large enough to show text comfortably
  const hubR = styles.wheelShape === "donut" ? innerR * 0.45 : Math.max(36, diameter * 0.095);
  const hubSize = hubR * 2;

  const colors = getSegmentColors(
    entries.map((e) => e.text),
    styles.paletteId,
    styles.monoMode ? styles.monoColor : undefined,
    styles.customPaletteColors
  );
  const entryColors = entries.map((e, i) => e.colorOverride || colors[i]);

  const getFontSize = () => {
    if (styles.fontSize === "sm") return 11;
    if (styles.fontSize === "md") return 14;
    if (styles.fontSize === "lg") return 18;
    const n = entries.length;
    if (n <= 6) return 16;
    if (n <= 12) return 13;
    if (n <= 24) return 10;
    return 8;
  };

  const playTick = useCallback((volume: number) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 440 + Math.random() * 200;
      gain.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }, []);

  const spin = useCallback(() => {
    if (isSpinning || entries.length < 2) return;
    setIsSpinning(true);
    setShowEditor(false);
    setSegmentEditor(null);
    setHoveredSegment(null);

    const extraSpins = 5 + Math.floor(Math.random() * 5);
    const randomAngle = Math.random() * 360;
    const totalRotation = extraSpins * 360 + randomAngle;

    startRotRef.current = rotationRef.current % 360;
    targetRotRef.current = rotationRef.current + totalRotation;
    startTimeRef.current = performance.now();

    let lastSegment = -1;

    const animate = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / SPIN_DURATION, 1);
      const eased = easeOut(progress);
      const current = startRotRef.current + eased * totalRotation;
      rotationRef.current = current;
      setDisplayRotation(current);

      const n = entries.length;
      const segAngle = 360 / n;
      const normalizedAngle = ((current % 360) + 360) % 360;
      const pointerAngle = (360 - normalizedAngle) % 360;
      const segIndex = Math.floor(pointerAngle / segAngle) % n;
      if (segIndex !== lastSegment) {
        lastSegment = segIndex;
        const vol = progress < 0.8 ? 0.8 : 1 - progress;
        playTick(vol);
      }

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        rotationRef.current = targetRotRef.current;
        setDisplayRotation(targetRotRef.current);
        setIsSpinning(false);
        const finalAngle = ((targetRotRef.current % 360) + 360) % 360;
        const pointerPos = (360 - finalAngle) % 360;
        const winnerIdx = Math.floor(pointerPos / segAngle) % n;
        onSpinComplete(entries[winnerIdx]?.text || "");
      }
    };

    animRef.current = requestAnimationFrame(animate);
  }, [entries, isSpinning, setIsSpinning, onSpinComplete, playTick]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        spin();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [spin]);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (tickTimerRef.current) clearTimeout(tickTimerRef.current);
    };
  }, []);

  const getBorderWidth = () => {
    if (styles.borderStyle === "none") return 0;
    if (styles.borderStyle === "thick") return 3;
    return 1.5;
  };

  const fontFamily = FONT_FAMILIES[styles.fontFamily] || FONT_FAMILIES.sans;
  const fontSize = getFontSize();
  const borderW = getBorderWidth();

  const openEditor = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditDraft({
      label: styles.centerLabel ?? "SPIN",
      bg: styles.centerBg ?? "#ffffff",
      textColor: styles.centerTextColor ?? "#1a1a1a",
    });
    setShowEditor(true);
    setSegmentEditor(null);
  };

  const commitEdit = () => {
    onUpdateStyle?.("centerLabel", editDraft.label);
    onUpdateStyle?.("centerBg", editDraft.bg);
    onUpdateStyle?.("centerTextColor", editDraft.textColor);
    setShowEditor(false);
  };

  if (entries.length === 0) {
    return (
      <div
        style={{ width: diameter, height: diameter }}
        className="flex items-center justify-center rounded-full border-4 border-dashed border-muted-foreground/30 bg-muted/20"
      >
        <p className="text-sm text-muted-foreground text-center px-8">Add entries to see the wheel</p>
      </div>
    );
  }

  const segAngle = 360 / entries.length;

  const renderSegment = (entry: WheelEntry, idx: number) => {
    const startAngle = idx * segAngle;
    const endAngle = (idx + 1) * segAngle;
    const color = entryColors[idx];

    let d: string;
    if (styles.wheelShape === "donut") {
      d = describeDonutArc(cx, cy, r, innerR, startAngle, endAngle);
    } else {
      d = describeArc(cx, cy, r, startAngle, endAngle);
    }

    const labelPos = getLabelPosition(cx, cy, r, startAngle, endAngle, innerR);
    const labelAngle = getLabelAngle(startAngle, endAngle);

    const maxChars = Math.max(6, Math.floor((segAngle / 360) * r * 0.5));
    const label = entry.text.length > maxChars + 3 ? entry.text.slice(0, maxChars) + "…" : entry.text;

    const isDark = isColorDark(color);
    const textColor = isDark ? "#ffffff" : "#1a1a1a";

    const transform =
      styles.labelOrientation === "radial"
        ? `rotate(${labelAngle}, ${labelPos.x}, ${labelPos.y})`
        : undefined;

    const isDonut = styles.wheelShape === "donut";

    return (
      <g
        key={entry.id}
        style={{ cursor: isSpinning ? "default" : "pointer" }}
        onClick={(e) => {
          if (isDonut && !isSpinning) {
            e.stopPropagation();
            setSegmentEditor({ id: entry.id, text: entry.text });
            setShowEditor(false);
          }
        }}
        onMouseEnter={() => { if (isDonut && !isSpinning) setHoveredSegment(entry.id); }}
        onMouseLeave={() => setHoveredSegment(null)}
        onContextMenu={(e) => {
          if (isSpinning) return;
          e.preventDefault();
          e.stopPropagation();
          setSegmentEditor({ id: entry.id, text: entry.text });
          setShowEditor(false);
        }}
      >
        <path
          d={d}
          fill={color}
          stroke={borderW > 0 ? "rgba(255,255,255,0.6)" : "none"}
          strokeWidth={borderW}
        />
        {isDonut && !isSpinning && hoveredSegment === entry.id && (
          <path d={d} fill="rgba(255,255,255,0.2)" stroke="none" style={{ pointerEvents: "none" }} />
        )}
        {entries.length <= 100 && (
          <text
            x={labelPos.x}
            y={labelPos.y}
            fill={textColor}
            fontSize={fontSize}
            fontFamily={fontFamily}
            fontWeight="600"
            textAnchor="middle"
            dominantBaseline="middle"
            transform={transform}
            style={{ userSelect: "none", pointerEvents: "none" }}
          >
            {label}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Pointer */}
      <div className="relative z-10 mb-[-16px]">
        <svg width={diameter} height={40} style={{ display: "block" }}>
          <polygon
            points={`${cx - 14},6 ${cx + 14},6 ${cx},34`}
            fill="#ef4444"
            stroke="white"
            strokeWidth={2}
            filter="drop-shadow(0 2px 4px rgba(0,0,0,0.3))"
          />
        </svg>
      </div>

      {/* Wheel + hub overlay */}
      <div className="relative" style={{ width: diameter, height: diameter }}>
        <svg
          width={diameter}
          height={diameter}
          viewBox={`0 0 ${diameter} ${diameter}`}
          style={{ cursor: isSpinning ? "default" : "pointer", display: "block" }}
          onClick={spin}
          data-testid="wheel-svg"
        >
          <g transform={`rotate(${displayRotation}, ${cx}, ${cy})`}>
            {entries.map((entry, idx) => renderSegment(entry, idx))}
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={2} />
          </g>

          {/* Fixed curved label inside the donut hole ring */}
          {styles.wheelShape === "donut" && styles.outerRingLabel && (() => {
            const textR = innerR * 0.78;
            const lx = cx - textR;
            const rx = cx + textR;
            const pathD = `M ${lx} ${cy} A ${textR} ${textR} 0 0 0 ${rx} ${cy}`;
            const fs = Math.max(7, Math.round(innerR * 0.16));
            return (
              <>
                <defs>
                  <path id="hole-label-path" d={pathD} />
                </defs>
                <text
                  fontFamily={FONT_FAMILIES[styles.fontFamily]}
                  fontSize={fs}
                  fill={styles.darkMode ? "#e2e8f0" : "#334155"}
                  fontWeight="700"
                  letterSpacing="0.04em"
                >
                  <textPath href="#hole-label-path" startOffset="50%" textAnchor="middle">
                    {styles.outerRingLabel}
                  </textPath>
                </text>
              </>
            );
          })()}
        </svg>


        {/* Hub — fixed center, does NOT rotate */}
        {styles.showCenter && (
          <div
            className="absolute flex items-center justify-center"
            style={{
              width: hubSize,
              height: hubSize,
              left: cx - hubR,
              top: cy - hubR,
              zIndex: 10,
            }}
          >
            <div
              className="relative group flex items-center justify-center rounded-full shadow-lg border-2 border-white/60 cursor-pointer select-none overflow-hidden"
              style={{
                width: hubSize,
                height: hubSize,
                background: styles.centerBg ?? "#ffffff",
                boxShadow: "0 2px 12px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.3)",
              }}
              onClick={(e) => { e.stopPropagation(); spin(); }}
              title="Click to spin"
              data-testid="button-center-spin"
            >
              <span
                className="font-extrabold tracking-wide leading-tight text-center px-1 break-words"
                style={{
                  color: styles.centerTextColor ?? "#1a1a1a",
                  fontSize: Math.max(10, hubSize * 0.22),
                  maxWidth: hubSize - 8,
                  wordBreak: "break-word",
                }}
              >
                {isSpinning ? "…" : (styles.centerLabel || "SPIN")}
              </span>

              {/* Edit icon overlay */}
              <button
                className="absolute bottom-1 right-1 opacity-60 hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 rounded-full p-0.5"
                onClick={openEditor}
                title="Edit center button"
                data-testid="button-open-center-editor"
              >
                <Pencil size={10} className="text-white" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Spin button */}
      <button
        onClick={spin}
        disabled={isSpinning || entries.length < 2}
        data-testid="button-spin"
        className={`mt-6 px-10 py-4 rounded-full text-white text-xl font-bold shadow-lg transition-all duration-200 ${
          isSpinning
            ? "bg-gray-400 cursor-not-allowed scale-95"
            : entries.length < 2
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 hover:scale-105 active:scale-95 cursor-pointer animate-pulse-slow"
        }`}
        style={
          !isSpinning && entries.length >= 2
            ? { boxShadow: "0 0 24px rgba(139, 92, 246, 0.5), 0 4px 16px rgba(0,0,0,0.2)" }
            : {}
        }
      >
        {isSpinning ? "Spinning..." : "SPIN"}
      </button>

      {/* Segment editor panel */}
      {segmentEditor && onUpdateEntry && (
        <div
          className="mt-4 w-full max-w-sm rounded-2xl border bg-card shadow-xl p-4 flex flex-col gap-3"
          data-testid="segment-editor-panel"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Edit Entry</span>
            <button onClick={() => setSegmentEditor(null)} className="text-muted-foreground hover:text-foreground">
              <X size={16} />
            </button>
          </div>
          <input
            autoFocus
            value={segmentEditor.text}
            onChange={(e) => setSegmentEditor((s) => s ? { ...s, text: e.target.value } : s)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onUpdateEntry(segmentEditor.id, segmentEditor.text);
                setSegmentEditor(null);
              }
              if (e.key === "Escape") setSegmentEditor(null);
            }}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
            data-testid="input-segment-edit"
          />
          <div className="flex gap-2">
            <button
              onClick={() => { onUpdateEntry(segmentEditor.id, segmentEditor.text); setSegmentEditor(null); }}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
              data-testid="button-confirm-segment-edit"
            >
              <Check size={14} /> Apply
            </button>
            <button
              onClick={() => setSegmentEditor(null)}
              className="px-4 rounded-lg border bg-background text-sm hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Center button editor panel */}
      {showEditor && (
        <div
          className="mt-4 w-full max-w-sm rounded-2xl border bg-card shadow-xl p-4 flex flex-col gap-3"
          data-testid="center-editor-panel"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Center Button</span>
            <button onClick={() => setShowEditor(false)} className="text-muted-foreground hover:text-foreground">
              <X size={16} />
            </button>
          </div>

          {/* Label input */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Label / Emoji</label>
            <input
              autoFocus
              value={editDraft.label}
              onChange={(e) => setEditDraft((d) => ({ ...d, label: e.target.value }))}
              onKeyDown={(e) => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setShowEditor(false); }}
              placeholder="SPIN"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
              data-testid="input-center-label"
            />
          </div>

          {/* Quick emojis */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Quick Emojis</label>
            <div className="grid grid-cols-8 gap-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => setEditDraft((d) => ({ ...d, label: emoji }))}
                  className={`text-lg rounded-md hover:bg-accent transition-colors py-0.5 ${editDraft.label === emoji ? "bg-accent ring-1 ring-primary" : ""}`}
                  title={emoji}
                  data-testid={`emoji-btn-${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Background color */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Background Color</label>
            <div className="flex flex-wrap gap-1.5 items-center">
              {CENTER_BG_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => setEditDraft((d) => ({ ...d, bg: c }))}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${editDraft.bg === c ? "border-primary scale-110" : "border-transparent"}`}
                  style={{ background: c, boxShadow: c === "#ffffff" ? "inset 0 0 0 1px #e5e7eb" : undefined }}
                  title={c}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="color"
                value={editDraft.bg}
                onChange={(e) => setEditDraft((d) => ({ ...d, bg: e.target.value }))}
                className="w-7 h-7 rounded cursor-pointer border border-border p-0 shrink-0"
                title="Pick color"
                data-testid="input-center-bg-color"
              />
              <input
                type="text"
                value={editDraft.bg}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setEditDraft((d) => ({ ...d, bg: val }));
                }}
                onBlur={(e) => {
                  if (!/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                    setEditDraft((d) => ({ ...d, bg: styles.centerBg ?? "#ffffff" }));
                  }
                }}
                maxLength={7}
                placeholder="#ffffff"
                className="flex-1 text-xs border rounded px-2 py-1 bg-background font-mono outline-none focus:ring-1 focus:ring-ring"
                data-testid="input-center-bg-hex"
              />
            </div>
          </div>

          {/* Text color */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Text Color</label>
            <div className="flex flex-wrap gap-1.5 items-center">
              {CENTER_TEXT_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => setEditDraft((d) => ({ ...d, textColor: c }))}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${editDraft.textColor === c ? "border-primary scale-110" : "border-transparent"}`}
                  style={{ background: c, boxShadow: c === "#ffffff" ? "inset 0 0 0 1px #e5e7eb" : undefined }}
                  title={c}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="color"
                value={editDraft.textColor}
                onChange={(e) => setEditDraft((d) => ({ ...d, textColor: e.target.value }))}
                className="w-7 h-7 rounded cursor-pointer border border-border p-0 shrink-0"
                title="Pick color"
                data-testid="input-center-text-color"
              />
              <input
                type="text"
                value={editDraft.textColor}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setEditDraft((d) => ({ ...d, textColor: val }));
                }}
                onBlur={(e) => {
                  if (!/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                    setEditDraft((d) => ({ ...d, textColor: styles.centerTextColor ?? "#1a1a1a" }));
                  }
                }}
                maxLength={7}
                placeholder="#1a1a1a"
                className="flex-1 text-xs border rounded px-2 py-1 bg-background font-mono outline-none focus:ring-1 focus:ring-ring"
                data-testid="input-center-text-hex"
              />
            </div>
          </div>

          {/* Live preview + actions */}
          <div className="flex items-center gap-3 pt-1">
            <div
              className="flex items-center justify-center rounded-full shrink-0 border-2 border-white/60 shadow"
              style={{
                width: 56,
                height: 56,
                background: editDraft.bg,
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              }}
            >
              <span className="font-extrabold text-center break-words leading-tight" style={{ color: editDraft.textColor, fontSize: 13, maxWidth: 48 }}>
                {editDraft.label || "SPIN"}
              </span>
            </div>
            <button
              onClick={commitEdit}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-primary text-primary-foreground py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
              data-testid="button-confirm-center"
            >
              <Check size={14} /> Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function isColorDark(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum < 128;
}
