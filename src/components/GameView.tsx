import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeftRight, CircleDot, Gauge, Home, Pause, Play, RotateCcw, Shield, Target, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { GameEngine } from "../game/GameEngine";
import type { HudState, MatchOptions, MatchResult } from "../game/types";
import { TeamBadge } from "./TeamBadge";

interface GameViewProps {
  options: MatchOptions;
  sound: boolean;
  onToggleSound: () => void;
  onRestart: () => void;
  onExit: () => void;
}

const initialHud: HudState = {
  homeScore: 0,
  awayScore: 0,
  clock: "00:00",
  phase: "kickoff",
  banner: "KICK OFF",
  bannerSub: "Preparing the match",
  toast: "",
  controlledName: "Your player",
  controlledNumber: 9,
  controlledRole: "FW",
  stamina: 100,
  shotPower: 0,
  possessionHome: 50,
  homeShots: 0,
  awayShots: 0,
  players: [],
  ball: { x: 0, z: 0 },
  paused: false,
};

function Radar({ hud, options }: { hud: HudState; options: MatchOptions }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-slate-950/65 p-2 shadow-xl backdrop-blur-md">
      <div className="mb-1 flex items-center justify-between px-1 text-[7px] font-black uppercase tracking-[0.2em] text-slate-400">
        <span>Match radar</span><span className="text-emerald-300">Live</span>
      </div>
      <svg viewBox="-38 -56 76 112" className="h-[154px] w-[112px] rounded-lg bg-emerald-950/70 sm:h-[176px] sm:w-[128px]">
        <rect x="-34" y="-52.5" width="68" height="105" fill="rgba(16,100,62,.45)" stroke="rgba(255,255,255,.5)" strokeWidth=".45" />
        <line x1="-34" y1="0" x2="34" y2="0" stroke="rgba(255,255,255,.42)" strokeWidth=".4" />
        <circle cx="0" cy="0" r="9.15" fill="none" stroke="rgba(255,255,255,.42)" strokeWidth=".4" />
        <rect x="-20.16" y="-52.5" width="40.32" height="16.5" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth=".35" />
        <rect x="-20.16" y="36" width="40.32" height="16.5" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth=".35" />
        <rect x="-7.32" y="-54" width="14.64" height="1.6" fill="none" stroke="white" strokeWidth=".5" />
        <rect x="-7.32" y="52.4" width="14.64" height="1.6" fill="none" stroke="white" strokeWidth=".5" />
        {hud.players.map((player) => (
          <circle
            key={player.id}
            cx={player.x}
            cy={player.z}
            r={player.controlled ? 2.15 : 1.35}
            fill={player.team === "home" ? options.homeTeam.primary : options.awayTeam.primary}
            stroke={player.controlled ? "#fff" : "rgba(0,0,0,.55)"}
            strokeWidth={player.controlled ? 0.75 : 0.3}
          />
        ))}
        <circle cx={hud.ball.x} cy={hud.ball.z} r="1.05" fill="#fff" stroke="#0f172a" strokeWidth=".35" />
      </svg>
    </div>
  );
}

function StatRow({ label, home, away, suffix = "" }: { label: string; home: number; away: number; suffix?: string }) {
  const total = home + away;
  const homeWidth = total === 0 ? 50 : (home / total) * 100;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-display text-lg font-bold text-white">{home}{suffix}</span>
        <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">{label}</span>
        <span className="font-display text-lg font-bold text-white">{away}{suffix}</span>
      </div>
      <div className="flex h-1 gap-1 overflow-hidden rounded-full">
        <div className="flex justify-end rounded-full bg-white/10" style={{ width: "50%" }}><div className="h-full rounded-full bg-cyan-300" style={{ width: `${homeWidth}%` }} /></div>
        <div className="rounded-full bg-white/10" style={{ width: "50%" }}><div className="h-full rounded-full bg-rose-400" style={{ width: `${100 - homeWidth}%` }} /></div>
      </div>
    </div>
  );
}

export function GameView({ options, sound, onToggleSound, onRestart, onExit }: GameViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const stickPointer = useRef<number | null>(null);
  const [hud, setHud] = useState<HudState>(initialHud);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    if (!containerRef.current) return;
    const engine = new GameEngine(containerRef.current, options, {
      onHud: setHud,
      onFullTime: (matchResult) => {
        setResult(matchResult);
        setPaused(false);
      },
      onPauseToggle: () => setPaused((value) => !value),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [options]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || result !== null);
  }, [paused, result]);

  useEffect(() => {
    engineRef.current?.setSound(sound);
  }, [sound]);

  const updateStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = stickRef.current?.getBoundingClientRect();
    if (!rect) return;
    let x = event.clientX - (rect.left + rect.width / 2);
    let y = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(x, y);
    const max = rect.width * 0.32;
    if (distance > max) {
      x = (x / distance) * max;
      y = (y / distance) * max;
    }
    setStick({ x, y });
    engineRef.current?.setVirtualMove(x / max, y / max);
  };

  const releaseStick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stickPointer.current !== event.pointerId) return;
    stickPointer.current = null;
    setStick({ x: 0, y: 0 });
    engineRef.current?.setVirtualMove(0, 0);
  };

  const touchAction = (action: () => void) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    action();
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#06101c] text-white select-none">
      <div ref={containerRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(2,6,23,.35)_0%,transparent_18%,transparent_75%,rgba(2,6,23,.45)_100%)]" />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center p-3 sm:p-5">
        <div className="flex items-stretch overflow-hidden rounded-xl border border-white/20 bg-[#07101ddd] shadow-2xl backdrop-blur-lg">
          <div className="flex min-w-[56px] items-center justify-center gap-2 px-2 py-2 sm:min-w-[122px] sm:px-4">
            <TeamBadge team={options.homeTeam} size="sm" />
            <span className="hidden text-xs font-black tracking-wider sm:inline">{options.homeTeam.short}</span>
          </div>
          <div className="flex items-center gap-2 bg-white/[0.07] px-3 py-1.5 sm:gap-5 sm:px-7">
            <span className="font-display text-3xl font-black sm:text-4xl">{hud.homeScore}</span>
            <div className="text-center">
              <div className="font-display text-lg font-bold leading-none text-cyan-200 sm:text-xl">{hud.clock}</div>
              <div className="mt-1 text-[6px] font-bold uppercase tracking-[0.22em] text-slate-400 sm:text-[7px]">Match time</div>
            </div>
            <span className="font-display text-3xl font-black sm:text-4xl">{hud.awayScore}</span>
          </div>
          <div className="flex min-w-[56px] items-center justify-center gap-2 px-2 py-2 sm:min-w-[122px] sm:px-4">
            <span className="hidden text-xs font-black tracking-wider sm:inline">{options.awayTeam.short}</span>
            <TeamBadge team={options.awayTeam} size="sm" />
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-3 z-30 flex gap-2 sm:right-5 sm:top-5">
        <button onClick={onToggleSound} className="hidden h-9 w-9 place-items-center rounded-full border border-white/15 bg-slate-950/60 text-slate-300 backdrop-blur transition hover:bg-slate-800 hover:text-white sm:grid" aria-label="Toggle sound">
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button onClick={() => setPaused(true)} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-slate-950/60 text-slate-300 backdrop-blur transition hover:bg-slate-800 hover:text-white" aria-label="Pause match">
          <Pause className="h-4 w-4" />
        </button>
      </div>

      <div className={`pointer-events-none absolute z-20 ${isTouch ? "left-3 top-[76px]" : "bottom-6 left-6"}`}>
        <div className="w-[205px] rounded-2xl border border-white/15 bg-slate-950/70 p-3 shadow-xl backdrop-blur-md sm:w-[245px] sm:p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-cyan-300/30 bg-cyan-300/10 font-display text-2xl font-black text-cyan-200">{hud.controlledNumber}</div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold sm:text-sm">{hud.controlledName}</div>
              <div className="mt-0.5 flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.15em] text-slate-400"><span>{hud.controlledRole}</span><span className="h-1 w-1 rounded-full bg-slate-600" /><span className="text-cyan-300">You</span></div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Zap className={`h-3.5 w-3.5 ${hud.stamina < 25 ? "text-rose-400" : "text-amber-300"}`} />
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full transition-all ${hud.stamina < 25 ? "bg-rose-400" : "bg-gradient-to-r from-amber-300 to-lime-300"}`} style={{ width: `${hud.stamina}%` }} /></div>
            <span className="w-6 text-right text-[8px] font-bold text-slate-400">{Math.round(hud.stamina)}</span>
          </div>
        </div>
      </div>

      <div className={`absolute z-20 ${isTouch ? "right-3 top-[76px] scale-[.82] origin-top-right" : "bottom-6 right-6"}`}>
        <Radar hud={hud} options={options} />
      </div>

      {!isTouch && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 hidden justify-center lg:flex">
          <div className="flex items-center gap-4 rounded-full border border-white/10 bg-slate-950/55 px-5 py-2 text-[9px] font-semibold text-slate-300 backdrop-blur-md">
            <span><b className="text-white">WASD</b> Move</span><span className="h-3 w-px bg-white/15" />
            <span><b className="text-white">Shift</b> Sprint</span><span className="h-3 w-px bg-white/15" />
            <span><b className="text-white">J</b> Pass</span><span className="h-3 w-px bg-white/15" />
            <span><b className="text-white">K</b> Shoot</span><span className="h-3 w-px bg-white/15" />
            <span><b className="text-white">L</b> Through</span><span className="h-3 w-px bg-white/15" />
            <span><b className="text-white">Space</b> Switch</span>
          </div>
        </div>
      )}

      {hud.shotPower > 0 && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-30 w-56 -translate-x-1/2 text-center">
          <div className="mb-1.5 text-[9px] font-black uppercase tracking-[0.25em] text-white">Shot power</div>
          <div className="h-2.5 overflow-hidden rounded-full border border-white/20 bg-slate-950/60 p-0.5"><div className="h-full rounded-full bg-gradient-to-r from-lime-300 via-amber-300 to-rose-500" style={{ width: `${Math.max(8, hud.shotPower * 100)}%` }} /></div>
        </div>
      )}

      {hud.banner && (
        <div className="pointer-events-none absolute inset-x-0 top-[24%] z-30 flex justify-center px-4">
          <div className="banner-enter text-center">
            <div className={`font-display text-6xl font-black italic uppercase leading-none tracking-tight drop-shadow-[0_5px_25px_rgba(0,0,0,.65)] sm:text-8xl ${hud.phase === "goal" ? "bg-gradient-to-r from-amber-200 via-white to-cyan-200 bg-clip-text text-transparent" : "text-white"}`}>{hud.banner}</div>
            <div className="mt-3 inline-block rounded-full border border-white/15 bg-slate-950/65 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-200 backdrop-blur-md">{hud.bannerSub}</div>
          </div>
        </div>
      )}

      {hud.toast && !hud.banner && (
        <div className="pointer-events-none absolute left-1/2 top-[22%] z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-slate-950/70 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-xl backdrop-blur-md">{hud.toast}</div>
      )}

      {isTouch && (
        <div className="absolute inset-x-0 bottom-0 z-40 flex items-end justify-between px-5 pb-6">
          <div
            ref={stickRef}
            className="relative h-28 w-28 touch-none rounded-full border border-white/20 bg-slate-950/40 shadow-xl backdrop-blur-sm"
            onPointerDown={(event) => {
              event.preventDefault();
              stickPointer.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
              updateStick(event);
            }}
            onPointerMove={(event) => {
              if (stickPointer.current === event.pointerId) updateStick(event);
            }}
            onPointerUp={releaseStick}
            onPointerCancel={releaseStick}
          >
            <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-white/15 shadow-lg" style={{ transform: `translate(calc(-50% + ${stick.x}px), calc(-50% + ${stick.y}px))` }} />
            <span className="absolute inset-x-0 bottom-2 text-center text-[7px] font-bold uppercase tracking-widest text-white/50">Move</span>
          </div>
          <div className="grid grid-cols-3 items-end gap-2">
            <button onPointerDown={touchAction(() => engineRef.current?.switchPlayer())} className="grid h-12 w-12 touch-none place-items-center rounded-full border border-white/20 bg-slate-900/70 text-[8px] font-black text-cyan-200 backdrop-blur"><ArrowLeftRight className="mb-0.5 h-4 w-4" />SWITCH</button>
            <button onPointerDown={touchAction(() => engineRef.current?.actionThrough())} className="grid h-12 w-12 touch-none place-items-center rounded-full border border-white/20 bg-slate-900/70 text-[8px] font-black text-violet-200 backdrop-blur"><Target className="mb-0.5 h-4 w-4" />THRU</button>
            <button onPointerDown={touchAction(() => engineRef.current?.actionPass())} className="grid h-14 w-14 touch-none place-items-center rounded-full border border-cyan-200/40 bg-cyan-500/70 text-[9px] font-black text-white shadow-lg backdrop-blur"><CircleDot className="mb-0.5 h-4 w-4" />PASS</button>
            <button
              onPointerDown={(event) => { event.preventDefault(); engineRef.current?.setVirtualSprint(true); }}
              onPointerUp={() => engineRef.current?.setVirtualSprint(false)}
              onPointerCancel={() => engineRef.current?.setVirtualSprint(false)}
              className="col-start-1 grid h-12 w-12 touch-none place-items-center rounded-full border border-white/20 bg-slate-900/70 text-[8px] font-black text-amber-200 backdrop-blur"
            ><Zap className="mb-0.5 h-4 w-4" />RUN</button>
            <button
              onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); engineRef.current?.startShot(); }}
              onPointerUp={() => engineRef.current?.releaseShot()}
              onPointerCancel={() => engineRef.current?.releaseShot()}
              className="col-span-2 grid h-16 w-full touch-none place-items-center rounded-2xl border border-rose-200/40 bg-rose-500/75 text-xs font-black tracking-wider text-white shadow-lg backdrop-blur"
            >SHOOT</button>
          </div>
        </div>
      )}

      {paused && !result && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0b1728] shadow-2xl">
            <div className="border-b border-white/10 p-6 text-center">
              <div className="text-[9px] font-black uppercase tracking-[0.3em] text-cyan-300">Match paused</div>
              <h2 className="mt-2 font-display text-4xl font-black uppercase italic">Take a breath</h2>
              <div className="mt-3 font-display text-xl font-bold text-slate-300">{options.homeTeam.short} {hud.homeScore} <span className="mx-2 text-slate-600">—</span> {hud.awayScore} {options.awayTeam.short}</div>
            </div>
            <div className="space-y-2 p-5">
              <button onClick={() => setPaused(false)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 transition hover:bg-cyan-200"><Play className="h-4 w-4 fill-current" /> Resume match</button>
              <button onClick={onRestart} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-3 text-xs font-bold text-slate-200 transition hover:bg-white/10"><RotateCcw className="h-4 w-4" /> Restart match</button>
              <button onClick={onExit} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-5 py-3 text-xs font-bold text-slate-200 transition hover:bg-white/10"><Home className="h-4 w-4" /> Quit to main menu</button>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-white/10 bg-black/15 p-4 text-center text-[8px] text-slate-500">
              <span><b className="block text-slate-300">J / Z</b>Pass · tackle</span><span><b className="block text-slate-300">K / X</b>Shoot · slide</span><span><b className="block text-slate-300">L / C</b>Through · switch</span>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="absolute inset-0 z-[60] grid place-items-center overflow-y-auto bg-slate-950/85 p-4 backdrop-blur-lg">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-[#0b1728] shadow-2xl">
            <div className="relative overflow-hidden border-b border-white/10 px-6 py-7 text-center">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(56,189,248,.17),transparent_65%)]" />
              <div className="relative">
                <div className="flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-[0.3em] text-cyan-300"><Trophy className="h-4 w-4" /> Full time</div>
                <h2 className="mt-2 font-display text-4xl font-black uppercase italic">{result.homeScore > result.awayScore ? "Victory" : result.homeScore < result.awayScore ? "Defeat" : "Honours even"}</h2>
                <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                  <div><TeamBadge team={options.homeTeam} size="lg" className="mx-auto" /><div className="mt-2 text-xs font-bold">{options.homeTeam.short}</div></div>
                  <div className="font-display text-6xl font-black tracking-tight">{result.homeScore}<span className="mx-3 text-slate-600">—</span>{result.awayScore}</div>
                  <div><TeamBadge team={options.awayTeam} size="lg" className="mx-auto" /><div className="mt-2 text-xs font-bold">{options.awayTeam.short}</div></div>
                </div>
              </div>
            </div>
            <div className="space-y-5 p-6 sm:px-9">
              <StatRow label="Possession" home={result.possessionHome} away={100 - result.possessionHome} suffix="%" />
              <StatRow label="Shots" home={result.homeShots} away={result.awayShots} />
              <StatRow label="Completed passes" home={result.homeCompletedPasses} away={result.awayCompletedPasses} />
              <StatRow label="Tackles won" home={result.homeTackles} away={result.awayTackles} />
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3 text-center"><Gauge className="mx-auto h-4 w-4 text-cyan-300" /><div className="mt-1.5 text-[8px] uppercase tracking-wider text-slate-500">Home pass accuracy</div><div className="mt-1 font-display text-xl font-bold">{result.homePasses ? Math.round((result.homeCompletedPasses / result.homePasses) * 100) : 0}%</div></div>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3 text-center"><Shield className="mx-auto h-4 w-4 text-rose-300" /><div className="mt-1.5 text-[8px] uppercase tracking-wider text-slate-500">Away pass accuracy</div><div className="mt-1 font-display text-xl font-bold">{result.awayPasses ? Math.round((result.awayCompletedPasses / result.awayPasses) * 100) : 0}%</div></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 bg-black/15 p-5">
              <button onClick={onExit} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-bold transition hover:bg-white/10"><Home className="h-4 w-4" /> Main menu</button>
              <button onClick={onRestart} className="flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-cyan-200"><RotateCcw className="h-4 w-4" /> Rematch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
