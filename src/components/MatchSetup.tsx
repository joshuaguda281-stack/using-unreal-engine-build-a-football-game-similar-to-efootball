import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Clock3, Gamepad2, Gauge, Shield, Shuffle, Swords, Volume2, VolumeX, Zap } from "lucide-react";
import { TEAMS } from "../game/teams";
import type { Difficulty, MatchOptions, Team } from "../game/types";
import { TeamBadge } from "./TeamBadge";
import { HowToPlay } from "./HowToPlay";

interface MatchSetupProps {
  sound: boolean;
  onToggleSound: () => void;
  onBack: () => void;
  onStart: (options: MatchOptions) => void;
}

const durations = [
  { value: 90, label: "1:30", sub: "Quick match" },
  { value: 180, label: "3:00", sub: "Standard" },
  { value: 300, label: "5:00", sub: "Full experience" },
];

const difficulties: Array<{ id: Difficulty; label: string; sub: string }> = [
  { id: "amateur", label: "Amateur", sub: "Relaxed AI" },
  { id: "professional", label: "Professional", sub: "Balanced" },
  { id: "world", label: "World Class", sub: "Elite AI" },
];

interface TeamPickerProps {
  label: string;
  selected: Team;
  other: Team;
  onSelect: (team: Team) => void;
}

function TeamPicker({ label, selected, other, onSelect }: TeamPickerProps) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-300">{label}</h3>
        <span className="text-[10px] text-slate-500">Swipe to browse all clubs</span>
      </div>
      <div className="team-scroll flex snap-x gap-2.5 overflow-x-auto pb-3">
        {TEAMS.map((team) => {
          const active = selected.id === team.id;
          const usedByOther = other.id === team.id;
          return (
            <button
              key={team.id}
              onClick={() => onSelect(team)}
              className={`relative min-w-[142px] snap-start rounded-2xl border p-3 text-left transition ${
                active
                  ? "border-cyan-300/70 bg-cyan-300/[0.11] shadow-[0_0_0_1px_rgba(103,232,249,.13)]"
                  : "border-white/[0.08] bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.07]"
              }`}
            >
              {active && <span className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-cyan-300 text-slate-950"><Check className="h-3 w-3" strokeWidth={3} /></span>}
              {usedByOther && !active && <span className="absolute right-2.5 top-2.5 rounded bg-white/10 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-slate-400">Other side</span>}
              <TeamBadge team={team} size="md" />
              <div className="mt-3 truncate text-xs font-bold text-white">{team.name}</div>
              <div className="mt-1 flex items-center justify-between text-[9px] text-slate-400">
                <span>OVR {team.rating}</span><span>{team.style}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function MatchSetup({ sound, onToggleSound, onBack, onStart }: MatchSetupProps) {
  const [home, setHome] = useState(TEAMS[0]);
  const [away, setAway] = useState(TEAMS[3]);
  const [difficulty, setDifficulty] = useState<Difficulty>("professional");
  const [duration, setDuration] = useState(180);
  const [showHelp, setShowHelp] = useState(false);

  const selectHome = (team: Team) => {
    if (team.id === away.id) setAway(home);
    setHome(team);
  };
  const selectAway = (team: Team) => {
    if (team.id === home.id) setHome(away);
    setAway(team);
  };
  const randomize = () => {
    const first = TEAMS[Math.floor(Math.random() * TEAMS.length)];
    let second = TEAMS[Math.floor(Math.random() * TEAMS.length)];
    while (second.id === first.id) second = TEAMS[Math.floor(Math.random() * TEAMS.length)];
    setHome(first);
    setAway(second);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07101e] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(14,165,233,.13),transparent_35%),radial-gradient(circle_at_95%_80%,rgba(37,99,235,.11),transparent_35%)]" />
      <div className="pitch-grid absolute inset-0 opacity-20" />
      <header className="relative z-10 border-b border-white/[0.08] bg-slate-950/25 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-4 py-4 sm:px-8 lg:px-12">
          <button onClick={onBack} className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 transition hover:text-white"><ArrowLeft className="h-4 w-4" /> Main menu</button>
          <div className="font-display text-xl font-black italic">PITCH <span className="text-cyan-300">PRO</span></div>
          <div className="flex gap-2">
            <button onClick={() => setShowHelp(true)} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 hover:text-white" aria-label="Controls"><Gamepad2 className="h-4 w-4" /></button>
            <button onClick={onToggleSound} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 hover:text-white" aria-label="Toggle sound">{sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1500px] px-4 py-7 sm:px-8 lg:px-12 lg:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.28em] text-cyan-300"><Swords className="h-4 w-4" /> Kick off</div>
            <h1 className="font-display text-4xl font-black uppercase italic tracking-tight sm:text-5xl">Set up your match</h1>
          </div>
          <button onClick={randomize} className="flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"><Shuffle className="h-4 w-4" /> Random fixture</button>
        </div>

        <div className="mt-7 grid gap-6 xl:grid-cols-[1fr_350px]">
          <div className="min-w-0 space-y-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.075] to-white/[0.025] p-5 sm:p-7">
              <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/[0.06] blur-3xl" />
              <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
                <div className="text-center">
                  <TeamBadge team={home} size="xl" className="mx-auto" />
                  <div className="mt-4 truncate text-sm font-black sm:text-lg">{home.name}</div>
                  <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300">Your club · {home.rating}</div>
                </div>
                <div className="text-center">
                  <div className="font-display text-3xl font-black italic text-slate-600 sm:text-4xl">VS</div>
                  <div className="mt-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-[9px] font-bold text-slate-400">{durations.find((item) => item.value === duration)?.label}</div>
                </div>
                <div className="text-center">
                  <TeamBadge team={away} size="xl" className="mx-auto" />
                  <div className="mt-4 truncate text-sm font-black sm:text-lg">{away.name}</div>
                  <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-rose-300">CPU · {away.rating}</div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-slate-950/30 p-4 sm:p-6">
              <div className="space-y-6">
                <TeamPicker label="01 · Your club" selected={home} other={away} onSelect={selectHome} />
                <div className="h-px bg-white/[0.07]" />
                <TeamPicker label="02 · Opponent" selected={away} other={home} onSelect={selectAway} />
              </div>
            </div>
          </div>

          <aside className="h-fit rounded-3xl border border-white/10 bg-[#0b1728]/90 p-5 shadow-2xl backdrop-blur-xl sm:p-6 xl:sticky xl:top-6">
            <h2 className="font-display text-2xl font-black uppercase italic">Match settings</h2>
            <div className="mt-6">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400"><Clock3 className="h-3.5 w-3.5 text-cyan-300" /> Match length</div>
              <div className="grid grid-cols-3 gap-2">
                {durations.map((item) => (
                  <button key={item.value} onClick={() => setDuration(item.value)} className={`rounded-xl border px-2 py-3 text-center transition ${duration === item.value ? "border-cyan-300/60 bg-cyan-300/10" : "border-white/[0.08] bg-white/[0.035] hover:bg-white/[0.07]"}`}>
                    <div className={`font-display text-xl font-black ${duration === item.value ? "text-cyan-300" : "text-white"}`}>{item.label}</div>
                    <div className="mt-1 text-[8px] text-slate-500">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-6">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400"><Gauge className="h-3.5 w-3.5 text-cyan-300" /> Difficulty</div>
              <div className="space-y-2">
                {difficulties.map((item) => (
                  <button key={item.id} onClick={() => setDifficulty(item.id)} className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${difficulty === item.id ? "border-cyan-300/60 bg-cyan-300/10" : "border-white/[0.08] bg-white/[0.035] hover:bg-white/[0.07]"}`}>
                    <div><div className="text-xs font-bold">{item.label}</div><div className="mt-0.5 text-[9px] text-slate-500">{item.sub}</div></div>
                    <div className={`grid h-4 w-4 place-items-center rounded-full border ${difficulty === item.id ? "border-cyan-300 bg-cyan-300" : "border-slate-600"}`}>{difficulty === item.id && <Check className="h-2.5 w-2.5 text-slate-950" strokeWidth={4} />}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.07] bg-black/20 p-3">
              <div className="flex items-center gap-2 text-[9px] text-slate-400"><Zap className="h-3.5 w-3.5 text-amber-300" /> Stamina sprint</div>
              <div className="flex items-center gap-2 text-[9px] text-slate-400"><Shield className="h-3.5 w-3.5 text-emerald-300" /> Smart defending</div>
            </div>
            <button onClick={() => onStart({ homeTeam: home, awayTeam: away, difficulty, duration, sound })} className="group mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-5 py-4 text-sm font-black uppercase tracking-[0.13em] text-slate-950 shadow-lg shadow-cyan-950/30 transition hover:-translate-y-0.5 hover:shadow-cyan-400/20">
              Start match <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[9px] text-slate-500"><ChevronLeft className="h-3 w-3" /> You control {home.short}; {away.short} is CPU</div>
          </aside>
        </div>
      </main>
      {showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}
    </div>
  );
}
