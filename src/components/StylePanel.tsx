import { WheelStyles } from "@/hooks/useWheelState";
import { COLOR_PALETTES } from "@/lib/wheelUtils";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Lock } from "lucide-react";
import { useIsPro } from "@/contexts/TierContext";

type StyleKey = keyof WheelStyles;

interface StylePanelProps {
  styles: WheelStyles;
  onUpdate: <K extends StyleKey>(key: K, value: WheelStyles[K]) => void;
  onOpenUpgrade: () => void;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-1.5">{children}</div>
    </div>
  );
}

function SelectRow({
  label,
  value,
  options,
  onChange,
  testId,
  locked,
  onLockClick,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  testId: string;
  locked?: boolean;
  onLockClick?: () => void;
}) {
  if (locked) {
    return (
      <Row label={label}>
        <button
          onClick={onLockClick}
          className="flex items-center gap-1 text-xs text-amber-600 border border-amber-300 rounded px-2 py-1 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 transition-colors"
          data-testid={`locked-${testId}`}
        >
          <Lock size={11} />
          Pro
        </button>
      </Row>
    );
  }
  return (
    <Row label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-xs border rounded px-2 py-1 bg-background text-foreground"
        data-testid={testId}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Row>
  );
}

function ProBanner({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2 p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors"
      data-testid="style-pro-banner"
    >
      <Lock size={12} className="shrink-0 text-amber-600" />
      <span><span className="font-medium">Pro feature.</span> Upgrade to customize colors.</span>
    </button>
  );
}

export function StylePanel({ styles, onUpdate, onOpenUpgrade }: StylePanelProps) {
  const isPro = useIsPro();

  return (
    <div className="flex flex-col gap-0.5 py-1">
      {/* Color Palettes */}
      <div className="mb-3">
        <div className="flex items-center gap-2 mb-2">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">Color Palette</Label>
          {!isPro && <Lock size={11} className="text-amber-500" />}
        </div>

        {isPro ? (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {COLOR_PALETTES.map((palette) => (
                <button
                  key={palette.id}
                  onClick={() => onUpdate("paletteId", palette.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                    styles.paletteId === palette.id && !styles.monoMode
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border hover:bg-accent/40"
                  }`}
                  data-testid={`button-palette-${palette.id}`}
                >
                  <div className="flex gap-0.5 shrink-0">
                    {palette.colors.slice(0, 4).map((c, i) => (
                      <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                  <span className="text-xs truncate">{palette.name}</span>
                </button>
              ))}
              <button
                onClick={() => onUpdate("paletteId", "custom")}
                className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                  styles.paletteId === "custom" && !styles.monoMode
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border hover:bg-accent/40"
                }`}
                data-testid="button-palette-custom"
              >
                <div className="flex gap-0.5 shrink-0">
                  {(styles.customPaletteColors ?? []).slice(0, 4).map((c, i) => (
                    <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <span className="text-xs truncate">Custom</span>
              </button>
            </div>

            {styles.paletteId === "custom" && !styles.monoMode && (
              <div className="mt-3 flex flex-col gap-2">
                <Label className="text-xs text-muted-foreground">Edit your palette colors</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(styles.customPaletteColors ?? []).map((color, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => {
                          const updated = [...(styles.customPaletteColors ?? [])];
                          updated[i] = e.target.value;
                          onUpdate("customPaletteColors", updated);
                        }}
                        className="w-7 h-7 rounded cursor-pointer border border-border p-0 shrink-0"
                        title={`Color ${i + 1}`}
                        data-testid={`custom-palette-color-${i}`}
                      />
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => {
                          const val = e.target.value.trim();
                          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                            const updated = [...(styles.customPaletteColors ?? [])];
                            updated[i] = val;
                            onUpdate("customPaletteColors", updated);
                          }
                        }}
                        maxLength={7}
                        placeholder="#000000"
                        className="flex-1 min-w-0 text-xs border rounded px-1.5 py-1 bg-background font-mono outline-none focus:ring-1 focus:ring-ring"
                        data-testid={`custom-palette-hex-${i}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <ProBanner onClick={onOpenUpgrade} />
        )}
      </div>

      <Separator />

      {/* Monochrome */}
      <div className="py-2">
        <Row label="Monochrome">
          <Switch
            checked={styles.monoMode}
            onCheckedChange={(v) => onUpdate("monoMode", v)}
            data-testid="switch-mono-mode"
          />
        </Row>
        {styles.monoMode && (
          <div className="flex items-center gap-2 mt-1">
            <Label className="text-xs text-muted-foreground">Color</Label>
            <input
              type="color"
              value={styles.monoColor}
              onChange={(e) => onUpdate("monoColor", e.target.value)}
              className="w-8 h-6 rounded border cursor-pointer"
              data-testid="input-mono-color"
            />
            <span className="text-xs text-muted-foreground">{styles.monoColor}</span>
          </div>
        )}
      </div>

      <Separator />

      {/* Shape & Size */}
      <SelectRow
        label="Wheel Shape"
        value={styles.wheelShape}
        options={[
          { value: "circle", label: "Classic" },
          { value: "donut", label: "Donut" },
        ]}
        onChange={(v) => onUpdate("wheelShape", v as WheelStyles["wheelShape"])}
        testId="select-wheel-shape"
      />
      {styles.wheelShape === "donut" && (
        <div className="py-2 flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Center Hole Text</Label>
          <input
            type="text"
            value={styles.outerRingLabel ?? ""}
            onChange={(e) => onUpdate("outerRingLabel", e.target.value)}
            placeholder="e.g. Good Luck!"
            maxLength={80}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
            data-testid="input-outer-ring-label"
          />
        </div>
      )}
      <SelectRow
        label="Wheel Size"
        value={styles.wheelSize}
        options={[
          { value: "sm", label: "Small" },
          { value: "md", label: "Medium" },
          { value: "lg", label: "Large" },
        ]}
        onChange={(v) => onUpdate("wheelSize", v as WheelStyles["wheelSize"])}
        testId="select-wheel-size"
      />
      <SelectRow
        label="Border Style"
        value={styles.borderStyle}
        options={[
          { value: "none", label: "None" },
          { value: "thin", label: "Thin" },
          { value: "thick", label: "Thick" },
        ]}
        onChange={(v) => onUpdate("borderStyle", v as WheelStyles["borderStyle"])}
        testId="select-border-style"
        locked={!isPro}
        onLockClick={onOpenUpgrade}
      />

      <Separator />

      {/* Typography */}
      <SelectRow
        label="Font"
        value={styles.fontFamily}
        options={[
          { value: "sans", label: "Sans-serif" },
          { value: "serif", label: "Serif" },
          { value: "mono", label: "Monospace" },
          { value: "rounded", label: "Rounded" },
        ]}
        onChange={(v) => onUpdate("fontFamily", v as WheelStyles["fontFamily"])}
        testId="select-font-family"
        locked={!isPro}
        onLockClick={onOpenUpgrade}
      />
      <SelectRow
        label="Font Size"
        value={styles.fontSize}
        options={[
          { value: "auto", label: "Auto" },
          { value: "sm", label: "Small" },
          { value: "md", label: "Medium" },
          { value: "lg", label: "Large" },
        ]}
        onChange={(v) => onUpdate("fontSize", v as WheelStyles["fontSize"])}
        testId="select-font-size"
        locked={!isPro}
        onLockClick={onOpenUpgrade}
      />
      <SelectRow
        label="Labels"
        value={styles.labelOrientation}
        options={[
          { value: "radial", label: "Radial" },
          { value: "horizontal", label: "Horizontal" },
        ]}
        onChange={(v) => onUpdate("labelOrientation", v as WheelStyles["labelOrientation"])}
        testId="select-label-orientation"
      />

      <Separator />

      {/* Misc */}
      <Row label="Show Center Button">
        <Switch
          checked={styles.showCenter}
          onCheckedChange={(v) => onUpdate("showCenter", v)}
          data-testid="switch-show-center"
        />
      </Row>

      <Separator />

      {/* Winner title */}
      <div className="py-2 flex flex-col gap-1.5">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Winner Announcement</Label>
        <p className="text-xs text-muted-foreground">Customize the title shown when a winner is picked.</p>
        <input
          type="text"
          value={styles.winnerTitle ?? "We have a winner!"}
          onChange={(e) => onUpdate("winnerTitle", e.target.value)}
          placeholder="We have a winner!"
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
          data-testid="input-winner-title"
        />
      </div>
    </div>
  );
}
