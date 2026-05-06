import { cn } from "@/lib/utils";
import type { PinballControlItem } from "@/types/pinball";

export interface PinballControlsProps {
  heading: string;
  items: PinballControlItem[];
  className?: string;
}

export function PinballControls({
  heading,
  items,
  className,
}: PinballControlsProps) {
  return (
    <section className={cn("w-full text-left", className)}>
      <h2 className="mb-4 text-xl leading-7 font-bold text-white">{heading}</h2>

      <ul
        aria-label={heading}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {items.map((item) => (
          <li
            key={`${item.keyLabel}-${item.action}`}
            className="flex min-h-20 items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
          >
            <kbd className="inline-flex min-w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm font-medium leading-5 text-white">
              {item.keyLabel}
            </kbd>
            <span className="pt-1 text-sm leading-5 text-white/80">
              {item.action}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
