import type { Team } from "../game/types";

interface TeamBadgeProps {
  team: Team;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  sm: "h-8 w-8 text-[9px]",
  md: "h-11 w-11 text-[11px]",
  lg: "h-16 w-16 text-sm",
  xl: "h-24 w-24 text-xl",
};

export function TeamBadge({ team, size = "md", className = "" }: TeamBadgeProps) {
  return (
    <div
      className={`relative grid shrink-0 place-items-center font-black tracking-tight text-white shadow-lg ${sizes[size]} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${team.primary} 0 58%, ${team.secondary} 58% 100%)`,
        clipPath: "polygon(50% 0%, 92% 15%, 86% 70%, 50% 100%, 14% 70%, 8% 15%)",
        textShadow: "0 1px 5px rgba(0,0,0,.75)",
      }}
      aria-label={`${team.name} badge`}
    >
      <span className="-translate-y-0.5">{team.short}</span>
    </div>
  );
}
