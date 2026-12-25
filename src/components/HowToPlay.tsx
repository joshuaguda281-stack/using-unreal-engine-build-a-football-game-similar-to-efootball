import { ArrowLeftRight, CircleDot, Gamepad2, Keyboard, Move, Shield, Space, Target, X, Zap } from "lucide-react";

interface HowToPlayProps {
  onClose: () => void;
}

const controls = [
  { icon: Move, action: "Move / dribble", keys: "WASD / Arrow keys" },
  { icon: Zap, action: "Sprint", keys: "Hold Shift" },
  { icon: CircleDot, action: "Short pass / standing tackle", keys: "J or Z" },
  { icon: Target, action: "Through ball / switch player", keys: "L or C" },
  { icon: Target, action: "Shoot — hold for power", keys: "Hold & release K or X" },
  { icon: Shield, action: "Slide tackle", keys: "K or X while defending" },
  { icon: ArrowLeftRight, action: "Switch player", keys: "Space" },
  { icon: Space, action: "Pause match", keys: "Esc or P" },
];

export function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/85 p-4 backdrop-blur-md" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-[#0c1728] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-white/10 p-6 sm:p-8">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">
                <Gamepad2 className="h-4 w-4" /> Match controls
            </div>
            <h2 className="text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">How to play</h2>
            <p className="mt-2 text-sm text-slate-400">Simple controls. Skill on the ball, intelligence off it.</p>
          </div>
          <button onClick={onClose} className="rounded-full border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid gap-3 p-6 sm:grid-cols-2 sm:p-8">
          {controls.map(({ icon: Icon, action, keys }) => (
            <div key={action + keys} className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{action}</div>
                <div className="mt-0.5 text-xs font-medium text-slate-400">{keys}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-6 mb-6 flex items-start gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4 text-sm text-emerald-100 sm:mx-8 sm:mb-8">
          <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <p><strong className="text-white">Controller supported:</strong> left stick to move, A to pass, X to shoot, B for through balls, Y to switch, RB to sprint, and Menu to pause.</p>
        </div>
      </div>
    </div>
  );
}
