import { useState } from "react";
import { ArrowRight, ChevronRight, Gamepad2, ShieldCheck, Sparkles, Trophy, Users, Volume2, VolumeX, Zap } from "lucide-react";
import { TEAMS } from "../game/teams";
import { TeamBadge } from "./TeamBadge";
import { HowToPlay } from "./HowToPlay";

interface MainMenuProps {
  onPlay: () => void;
  sound: boolean;
  onToggleSound: () => void;
}

export function MainMenu({ onPlay, sound, onToggleSound }: MainMenuProps) {
  const [showHelp, setShowHelp] = useState(false);
  const home = TEAMS[0];
  const away = TEAMS[3];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060d18] text-white">
      <img src="/images/stadium-hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center opacity-55" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#060d18_0%,rgba(6,13,24,.93)_34%,rgba(6,13,24,.46)_70%,rgba(6,13,24,.7)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,#060d18_0%,transparent_42%,rgba(3,8,16,.55)_100%)]" />
      <div className="pitch-grid absolute inset-0 opacity-25" />

      <header className="relative z-10 mx-auto flex max-w-[1500px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-cyan-300 to-blue-600 shadow-lg shadow-cyan-950/40">
            <Trophy className="h-5 w-5 text-white" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-lime-300" />
          </div>
          <div>
            <div className="font-display text-2xl font-black italic leading-none tracking-tight">PITCH <span className="text-cyan-300">PRO</span></div>
            <div className="mt-1 text-[8px] font-bold uppercase tracking-[0.35em] text-slate-400">Football, unleashed</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowHelp(true)} className="hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex">
            <Gamepad2 className="h-4 w-4" /> Controls
          </button>
          <button onClick={onToggleSound} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 backdrop-blur transition hover:bg-white/10 hover:text-white" aria-label="Toggle sound">
            {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <div className="ml-2 hidden items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-300 md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" /> Online
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-176px)] max-w-[1500px] items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:px-12 lg:pb-24">
        <section className="max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" /> The beautiful game, reimagined
          </div>
          <h1 className="font-display text-[clamp(4.4rem,10vw,8.8rem)] font-black italic uppercase leading-[0.79] tracking-[-0.045em] text-white drop-shadow-2xl">
            Own the<br /><span className="bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 bg-clip-text text-transparent">pitch.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            Build attacks with purpose. Beat the press. Strike when it matters. A fast, skill-first 11-a-side football experience.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button onClick={onPlay} className="group flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-7 py-4 text-sm font-black uppercase tracking-[0.13em] text-slate-950 shadow-[0_12px_45px_rgba(56,189,248,.25)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_55px_rgba(56,189,248,.38)]">
              Play kick off <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
            <button onClick={() => setShowHelp(true)} className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-7 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/[0.12]">
              <Gamepad2 className="h-5 w-5" /> How to play
            </button>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-4">
            {[
              { icon: Users, title: "11 v 11", sub: "Full squads" },
              { icon: Zap, title: "Skill-based", sub: "Responsive controls" },
              { icon: ShieldCheck, title: "Smart AI", sub: "Three difficulties" },
            ].map(({ icon: Icon, title, sub }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-cyan-300"><Icon className="h-4 w-4" /></div>
                <div><div className="text-xs font-bold text-white">{title}</div><div className="text-[10px] text-slate-400">{sub}</div></div>
              </div>
            ))}
          </div>
        </section>

        <section className="hidden justify-self-end lg:block">
          <div className="relative w-[390px] overflow-hidden rounded-[28px] border border-white/15 bg-slate-950/45 p-1 shadow-2xl backdrop-blur-xl">
            <div className="absolute -right-20 -top-20 h-52 w-52 rounded-full bg-cyan-400/20 blur-3xl" />
            <div className="relative rounded-[24px] border border-white/[0.07] bg-gradient-to-b from-white/[0.08] to-transparent p-6">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-300">Featured fixture</span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-300">Kick off</span>
              </div>
              <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="text-center"><TeamBadge team={home} size="xl" className="mx-auto" /><div className="mt-4 text-sm font-bold">{home.name}</div><div className="mt-1 text-[10px] text-slate-400">OVR {home.rating}</div></div>
                <div className="font-display text-3xl font-black italic text-slate-500">VS</div>
                <div className="text-center"><TeamBadge team={away} size="xl" className="mx-auto" /><div className="mt-4 text-sm font-bold">{away.name}</div><div className="mt-1 text-[10px] text-slate-400">OVR {away.rating}</div></div>
              </div>
              <div className="mt-8 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/[0.08] bg-black/20 py-4 text-center">
                <div><div className="text-[9px] uppercase tracking-wider text-slate-500">Attack</div><div className="mt-1 font-display text-xl font-bold">{home.attack}</div></div>
                <div><div className="text-[9px] uppercase tracking-wider text-slate-500">Match</div><div className="mt-1 font-display text-xl font-bold">3:00</div></div>
                <div><div className="text-[9px] uppercase tracking-wider text-slate-500">Defense</div><div className="mt-1 font-display text-xl font-bold">{away.defense}</div></div>
              </div>
              <button onClick={onPlay} className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.07] px-4 py-3 text-xs font-bold uppercase tracking-wider transition hover:bg-white/[0.13]">
                Choose your clubs <ChevronRight className="h-4 w-4 text-cyan-300" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.07] bg-slate-950/35 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-5 py-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <span>Original clubs · Pure football</span>
          <span>3D match engine · Keyboard / controller / touch</span>
        </div>n      </footer>
      {showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}
    </div>
  );
}
