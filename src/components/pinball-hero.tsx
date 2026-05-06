import { cn } from "@/lib/utils";
import type { PinballLabel, PinballLabelTone } from "@/types/pinball";

const labelToneClasses: Record<PinballLabelTone, string> = {
  success: "bg-pinball-chip-success text-pinball-chip-success-foreground",
  accent: "bg-pinball-chip-accent text-pinball-chip-accent-foreground",
};

export interface PinballHeroProps {
  labels: PinballLabel[];
  title: string;
  subtitle: string;
  className?: string;
}

export function PinballHero({
  labels,
  title,
  subtitle,
  className,
}: PinballHeroProps) {
  return (
    <section className={cn("w-full max-w-3xl text-left", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {labels.map((label) => (
          <span
            key={`${label.tone}-${label.text}`}
            className={cn(
              "rounded-[4px] px-2 py-0.5 text-sm font-medium leading-5",
              labelToneClasses[label.tone]
            )}
          >
            {label.text}
          </span>
        ))}
      </div>

      <h1 className="mt-4 text-4xl leading-10 font-bold tracking-[-0.02em] text-white">
        {title}
      </h1>

      <p className="mt-2 max-w-2xl text-base leading-6 text-white/60">
        {subtitle}
      </p>
    </section>
  );
}
