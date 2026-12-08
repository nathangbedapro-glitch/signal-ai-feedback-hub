import { cn } from "@/lib/utils";

interface SignalLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function SignalLogo({ className, size = "md" }: SignalLogoProps) {
  const iconDim = size === "lg" ? 26 : size === "sm" ? 18 : 22;
  const textClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-primary"
      >
        <rect x="2" y="13" width="3.2" height="7" rx="1.6" fill="currentColor" opacity="0.4" />
        <rect x="7.6" y="9" width="3.2" height="11" rx="1.6" fill="currentColor" opacity="0.7" />
        <rect x="13.2" y="4" width="3.2" height="16" rx="1.6" fill="currentColor" />
        <rect x="18.8" y="10" width="3.2" height="10" rx="1.6" fill="currentColor" opacity="0.55" />
      </svg>
      <span className={cn("font-semibold tracking-tight text-foreground", textClass)}>
        signal<span className="text-primary">.</span>
      </span>
    </span>
  );
}
