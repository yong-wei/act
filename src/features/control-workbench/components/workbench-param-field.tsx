'use client';

interface WorkbenchParamFieldProps {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  description?: string;
  onChange: (nextValue: string) => void;
}

export function WorkbenchParamField({
  label,
  value,
  min,
  max,
  step,
  unit,
  description,
  onChange,
}: WorkbenchParamFieldProps) {
  const numericValue = Number(value);
  const sliderValue = Number.isFinite(numericValue)
    ? Math.min(max, Math.max(min, numericValue))
    : min;

  return (
    <div className="rounded-lg border border-border bg-card/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-foreground">{label}</label>
        <div className="flex items-center gap-1.5">
          <input
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            inputMode="decimal"
            className="h-8 w-24 rounded-md border border-border bg-background px-2 text-right font-mono text-xs text-foreground outline-none transition focus:border-primary"
          />
          {unit ? <span className="text-[11px] text-subtle">{unit}</span> : null}
        </div>
      </div>
      <input
        aria-label={`${label}滑块`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={sliderValue}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-1.5 w-full cursor-pointer accent-primary"
      />
      <div className="mt-1 flex items-center justify-between text-[11px] text-subtle">
        <span>{min}{unit ?? ''}</span>
        <span>{max}{unit ?? ''}</span>
      </div>
      {description ? (
        <p className="mt-1.5 text-xs leading-5 text-subtle">{description}</p>
      ) : null}
    </div>
  );
}
