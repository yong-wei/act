import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/lib/utils"

export interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  /** 指定对称双极零点值（例如舵角 0°），启用从零点向当前值双向高亮与中心刻度线 */
  centeredOrigin?: number;
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(({
  className,
  centeredOrigin,
  min = 0,
  max = 100,
  value,
  defaultValue,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}, ref) => {
  const isCentered = typeof centeredOrigin === 'number' && Number.isFinite(centeredOrigin) && max > min;
  const currentValue = (value?.[0] ?? defaultValue?.[0] ?? (isCentered ? centeredOrigin : min));
  const clampPct = (v: number) => Math.max(0, Math.min(100, ((v - min) / Math.max(max - min, 1e-9)) * 100));
  const originPct = isCentered ? clampPct(centeredOrigin) : 0;
  const valPct = clampPct(currentValue);
  const fillLeft = Math.min(originPct, valPct);
  const fillWidth = Math.abs(valPct - originPct);

  return (
    <SliderPrimitive.Root
      ref={ref}
      min={min}
      max={max}
      value={value}
      defaultValue={defaultValue}
      className={cn(
        "relative flex w-full touch-none select-none items-center",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        {isCentered ? (
          <>
            <span
              aria-hidden="true"
              data-slider-origin-tick
              className="pointer-events-none absolute top-0 z-[1] h-full w-0.5 -translate-x-1/2 bg-current opacity-40"
              style={{ left: `${originPct}%` }}
            />
            <span
              aria-hidden="true"
              data-slider-bipolar-fill
              className="pointer-events-none absolute top-0 h-full bg-primary transition-[left,width] duration-75"
              style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
            />
            <SliderPrimitive.Range className="hidden" />
          </>
        ) : (
          <SliderPrimitive.Range className="absolute h-full bg-primary" />
        )}
      </SliderPrimitive.Track>
      {/* 可访问名称必须落在 role="slider" 的手柄上，读屏和按名称定位才能识别 */}
      <SliderPrimitive.Thumb
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  );
})
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
