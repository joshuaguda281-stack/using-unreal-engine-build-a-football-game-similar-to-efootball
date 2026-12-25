import * as THREE from "three";
import type {
  EngineCallbacks,
  HudState,
  MatchOptions,
  MatchPhase,
  MatchResult,
  PlayerSnapshot,
  TeamSide,
} from "./types";
import { FIRST_NAMES, LAST_NAMES } from "./teams";
import { createBallModel, createPlayerModel, createStadium, type PlayerModel } from "./scene";
import { SoundManager } from "./SoundManager";

type Role = "GK" | "DF" | "MF" | "FW";

interface Player {
  id: number;
  team: TeamSide;
  name: string;
  number: number;
  role: Role;
  baseX: number;
  baseZ: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotation: number;
  stamina: number;
  speedFactor: number;
  model: PlayerModel;
  aiTimer: number;
  aiLane: number;
  tackleCooldown: number;
  kickCooldown: number;
  gkHold: number;
  animOffset: number;
}

interface PassInfo {
  team: TeamSide;
  targetId: number;
  through: boolean;
  fromUser: boolean;
}

interface Ball {
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  owner: number | null;
  lastKicker: number | null;
  kickAge: number;
  pass: PassInfo | null;
  lastTouch: TeamSide;
}

const FORMATION: Array<{ role: Role; x: number; z: number; number: number }> = [
  { role: "GK", x: 0, z: 47.5, number: 1 },
  { role: "DF", x: 24, z: 33, number: 2 },
  { role: "DF", x: 9, z: 36, number: 4 },
  { role: "DF", x: -9, z: 36, number: 5 },
  { role: "DF", x: -24, z: 33, number: 3 },
  { role: "MF", x: 20, z: 19, number: 7 },
  { role: "MF", x: 6, z: 23, number: 8 },
  { role: "MF", x: -6, z: 23, number: 6 },
  { role: "MF", x: -20, z: 19, number: 11 },
  { role: "FW", x: 7, z: 8, number: 9 },
  { role: "FW", x: -7, z: 8, number: 10 },
];

const DIFFICULTY = {
  amateur: { speed: 0.88, reaction: 0.78, tackle: 0.24, shot: 0.58, save: 0.54, pass: 0.42 },
  professional: { speed: 0.98, reaction: 0.52, tackle: 0.43, shot: 0.76, save: 0.7, pass: 0.3 },
  world: { speed: 1.07, reaction: 0.34, tackle: 0.62, shot: 0.92, save: 0.82, pass: 0.22 },
} as const;

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function directionFor(team: TeamSide) {
  return team === "home" ? -1 : 1;
}

function formatClock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}

export class GameEngine {
  private container: HTMLDivElement;
  private options: MatchOptions;
  private callbacks: EngineCallbacks;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(43, 16 / 9, 0.1, 280);
  private renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;
  private sound: SoundManager;
  private players: Player[] = [];
  private ballModel: THREE.Group;
  private ballShadow: THREE.Mesh;
  private ball: Ball = {
    x: 0, z: 0, y: 0.23, vx: 0, vy: 0, vz: 0,
    owner: null, lastKicker: null, kickAge: 0, pass: null, lastTouch: "home",
  };
  private controlledId: number | null = null;
  private phase: MatchPhase = "kickoff";
  private phaseTimer = 3;
  private matchTime = 0;
  private homeScore = 0;
  private awayScore = 0;
  private goalTeam: TeamSide = "home";
  private kickoffTeam: TeamSide = "home";
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private hudTimer = 0;
  private toast = "";
  private toastTimer = 0;
  private charging = false;
  private charge = 0;
  private keys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };
  private virtualSprint = false;
  private gamepadMove = { x: 0, z: 0 };
  private gamepadSprint = false;
  private gamepadButtons: boolean[] = [];
  private lookTarget = new THREE.Vector3(0, 0, -4);
  private elapsed = 0;
  private stats = {
    homeShots: 0,
    awayShots: 0,
    homePasses: 0,
    awayPasses: 0,
    homeCompletedPasses: 0,
    awayCompletedPasses: 0,
    homeTackles: 0,
    awayTackles: 0,
    homePossession: 0,
    awayPossession: 0,
  };

  constructor(container: HTMLDivElement, options: MatchOptions, callbacks: EngineCallbacks) {
    this.container = container;
    this.options = options;
    this.callbacks = callbacks;
    this.sound = new SoundManager(options.sound);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = "h-full w-full outline-none";
    this.renderer.domElement.tabIndex = 0;
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x07111f);
    this.scene.fog = new THREE.Fog(0x07111f, 95, 205);
    this.camera.position.set(0, 41, 32);

    const hemisphere = new THREE.HemisphereLight(0xd9efff, 0x173523, 1.85);
    this.scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(0xffffff, 2.55);
    sun.position.set(-26, 58, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -68;
    sun.shadow.camera.right = 68;
    sun.shadow.camera.top = 68;
    sun.shadow.camera.bottom = -68;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 150;
    sun.shadow.bias = -0.00025;
    this.scene.add(sun);

    createStadium(this.scene);
    this.createPlayers();
    this.ballModel = createBallModel();
    this.ballShadow = this.ballModel.children[2] as THREE.Mesh;
    this.scene.add(this.ballModel);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.resetKickoff("home", true);
    this.resize();
    this.updateCamera(1, true);
    this.frameId = requestAnimationFrame(this.animate);
  }

  private createPlayers() {
    const teamSeed = optionsSeed(this.options.homeTeam.id) + optionsSeed(this.options.awayTeam.id);
    (["home", "away"] as TeamSide[]).forEach((team, teamIndex) => {
      const teamData = team === "home" ? this.options.homeTeam : this.options.awayTeam;
      FORMATION.forEach((formation, index) => {
        const model = createPlayerModel(teamData.primary, teamData.secondary, formation.role === "GK");
        this.scene.add(model.group);
        const mirror = team === "away" ? -1 : 1;
        const ratingBoost = 0.95 + (teamData.rating - 82) * 0.006;
        const nameIndex = (teamSeed + teamIndex * 11 + index * 3) % FIRST_NAMES.length;
        const lastIndex = (teamSeed * 2 + teamIndex * 7 + index * 5) % LAST_NAMES.length;
        const player: Player = {
          id: teamIndex * 11 + index,
          team,
          name: `${FIRST_NAMES[nameIndex]} ${LAST_NAMES[lastIndex]}`,
          number: formation.number,
          role: formation.role,
          baseX: formation.x * mirror,
          baseZ: formation.z * mirror,
          x: formation.x * mirror,
          z: formation.z * mirror,
          vx: 0,
          vz: 0,
          rotation: team === "home" ? Math.PI : 0,
          stamina: 100,
          speedFactor: ratingBoost * (0.97 + ((index * 7) % 5) * 0.012),
          model,
          aiTimer: Math.random() * 0.5,
          aiLane: Math.random() > 0.5 ? 1 : -1,
          tackleCooldown: 0,
          kickCooldown: 0,
          gkHold: 0,
          animOffset: Math.random() * Math.PI * 2,
        };
        this.players.push(player);
      });
    });
  }

  private get homePlayers() {
    return this.players.filter((player) => player.team === "home");
  }

  private get awayPlayers() {
    return this.players.filter((player) => player.team === "away");
  }

  private get controlled() {
    return this.players.find((player) => player.id === this.controlledId) ?? null;
  }

  private teamPlayers(team: TeamSide) {
    return team === "home" ? this.homePlayers : this.awayPlayers;
  }

  private opponent(team: TeamSide): TeamSide {
    return team === "home" ? "away" : "home";
  }

  private notify(message: string, duration = 2.2) {
    this.toast = message;
    this.toastTimer = duration;
  }

  private setControlled(id: number | null) {
    if (id !== null) {
      const target = this.players[id];
      if (!target || target.team !== "home" || target.role === "GK") return;
    }
    if (this.controlledId !== null) {
      const previous = this.players[this.controlledId];
      previous.model.ring.visible = false;
      previous.model.indicator.visible = false;
    }
    this.controlledId = id;
    if (id !== null) {
      const player = this.players[id];
      player.model.ring.visible = true;
      player.model.indicator.visible = true;
    }
  }

  private resetKickoff(team: TeamSide, initial = false) {
    this.kickoffTeam = team;
    this.charging = false;
    this.charge = 0;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.pass = null;
    this.ball.kickAge = 0;
    this.ball.lastKicker = null;
    this.players.forEach((player) => {
      player.x = player.baseX;
      player.z = player.baseZ;
      player.vx = 0;
      player.vz = 0;
      player.rotation = player.team === "home" ? Math.PI : 0;
      player.aiTimer = 0.3 + Math.random() * 0.4;
      player.gkHold = 0;
      if (!initial) player.stamina = Math.min(100, player.stamina + 16);
    });
    const kickingPlayers = this.teamPlayers(team);
    const kicker = kickingPlayers[9];
    const partner = kickingPlayers[10];
    kicker.x = 0;
    kicker.z = team === "home" ? 0.65 : -0.65;
    partner.x = team === "home" ? -7 : 7;
    partner.z = team === "home" ? 6 : -6;
    this.ball.x = 0;
    this.ball.z = 0;
    this.ball.y = 0.23;
    this.ball.owner = kicker.id;
    this.ball.lastTouch = team;
    if (team === "home") this.setControlled(kicker.id);
    else this.setControlled(this.closestHomeFieldPlayer()?.id ?? 9);
    this.phase = "kickoff";
    this.phaseTimer = initial ? 3.1 : 2.25;
    this.toast = "";
    this.toastTimer = 0;
    this.updateBallOwner();
    this.updatePlayerModels(0);
  }

  private closestHomeFieldPlayer() {
    return this.homePlayers
      .filter((player) => player.role !== "GK")
      .sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z))[0];
  }

  private resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const gameKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyW", "KeyA", "KeyS", "KeyD", "KeyJ", "KeyK", "KeyL", "KeyZ", "KeyX", "KeyC"];
    if (gameKeys.includes(event.code)) event.preventDefault();
    if ((event.code === "Escape" || event.code === "KeyP") && !event.repeat) {
      this.callbacks.onPauseToggle();
      return;
    }
    this.keys.add(event.code);
    if (event.repeat || this.paused || this.phase !== "playing") return;
    if (event.code === "KeyJ" || event.code === "KeyZ") this.actionPass();
    if (event.code === "KeyL" || event.code === "KeyC") this.actionThrough();
    if (event.code === "Space") this.switchPlayer();
    if (event.code === "KeyK" || event.code === "KeyX") this.startShot();
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
    if (event.code === "KeyK" || event.code === "KeyX") this.releaseShot();
  };

  private onVisibilityChange = () => {
    if (document.hidden && !this.paused && this.phase !== "fulltime") this.callbacks.onPauseToggle();
  };

  setPaused(paused: boolean) {
    this.paused = paused;
    this.clock.getDelta();
    if (paused) {
      this.charging = false;
      this.charge = 0;
      this.keys.clear();
    }
    this.emitHud();
  }

  setSound(enabled: boolean) {
    this.options.sound = enabled;
    this.sound.setEnabled(enabled);
  }

  setVirtualMove(x: number, y: number) {
    this.virtualMove.x = x;
    this.virtualMove.z = y;
  }

  setVirtualSprint(active: boolean) {
    this.virtualSprint = active;
  }

  actionPass() {
    if (this.paused || this.phase !== "playing") return;
    const player = this.controlled;
    if (!player) return;
    if (this.ball.owner === player.id) {
      const target = this.findPassTarget(player, false, true);
      if (target) this.performPass(player, target, false, true);
      else this.notify("No passing option", 1.1);
    } else {
      this.tryManualTackle(false);
    }
  }

  actionThrough() {
    if (this.paused || this.phase !== "playing") return;
    const player = this.controlled;
    if (player && this.ball.owner === player.id) {
      const target = this.findPassTarget(player, true, true);
      if (target) this.performPass(player, target, true, true);
      else this.notify("No runner available", 1.1);
    } else {
      this.switchPlayer();
    }
  }

  startShot() {
    if (this.paused || this.phase !== "playing") return;
    const player = this.controlled;
    if (player && this.ball.owner === player.id) {
      this.charging = true;
      this.charge = Math.max(0.12, this.charge);
    } else {
      this.tryManualTackle(true);
    }
  }

  releaseShot() {
    if (!this.charging) return;
    const player = this.controlled;
    if (player && this.ball.owner === player.id && this.phase === "playing") {
      this.performShot(player, clamp(this.charge, 0.14, 1), true);
    } else {
      this.charging = false;
      this.charge = 0;
    }
  }

  switchPlayer() {
    if (this.paused || this.phase !== "playing") return;
    if (this.ball.owner !== null) {
      const owner = this.players[this.ball.owner];
      if (owner.team === "home" && owner.role !== "GK") {
        this.setControlled(owner.id);
        return;
      }
    }
    const candidates = this.homePlayers
      .filter((player) => player.role !== "GK")
      .sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
    const next = candidates.find((player) => player.id !== this.controlledId) ?? candidates[0];
    if (next) this.setControlled(next.id);
  }

  private getMoveInput() {
    let x = 0;
    let z = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) z -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) z += 1;
    x += this.virtualMove.x + this.gamepadMove.x;
    z += this.virtualMove.z + this.gamepadMove.z;
    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z, active: length > 0.12 };
  }

  private movePlayer(player: Player, dx: number, dz: number, speed: number, dt: number) {
    const responsiveness = 1 - Math.exp(-11 * dt);
    player.vx = lerp(player.vx, dx * speed, responsiveness);
    player.vz = lerp(player.vz, dz * speed, responsiveness);
    player.x = clamp(player.x + player.vx * dt, -33.1, 33.1);
    player.z = clamp(player.z + player.vz * dt, -51.4, 51.4);
    if (Math.hypot(player.vx, player.vz) > 0.35) {
      const targetRotation = Math.atan2(player.vx, player.vz);
      player.rotation = this.lerpAngle(player.rotation, targetRotation, 1 - Math.exp(-12 * dt));
    }
  }

  private moveToward(player: Player, x: number, z: number, speed: number, dt: number) {
    const dx = x - player.x;
    const dz = z - player.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.3) {
      this.movePlayer(player, 0, 0, speed, dt);
      return;
    }
    const slow = distance < 2 ? distance / 2 : 1;
    this.movePlayer(player, dx / distance, dz / distance, speed * slow, dt);
  }

  private lerpAngle(a: number, b: number, amount: number) {
    let difference = (b - a + Math.PI) % (Math.PI * 2) - Math.PI;
    if (difference < -Math.PI) difference += Math.PI * 2;
    return a + difference * amount;
  }

  private updateUser(player: Player, dt: number) {
    const input = this.getMoveInput();
    const sprintRequested = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || this.virtualSprint || this.gamepadSprint;
    const sprinting = sprintRequested && input.active && player.stamina > 1;
    if (sprinting) player.stamina = Math.max(0, player.stamina - 19 * dt);
    else player.stamina = Math.min(100, player.stamina + 10 * dt);
    let speed = (sprinting ? 8.8 : 6.25) * player.speedFactor;
    if (this.charging) speed *= 0.78;
    this.movePlayer(player, input.active ? input.x : 0, input.active ? input.z : 0, speed, dt);
    if (!input.active) {
      player.vx *= Math.exp(-3 * dt);
      player.vz *= Math.exp(-3 * dt);
    }
  }

  private updateAIWithBall(player: Player, dt: number) {
    const config = DIFFICULTY[this.options.difficulty];
    const dir = directionFor(player.team);
    const goalZ = dir * 52.5;
    const goalDistance = Math.abs(goalZ - player.z);
    const opponents = this.teamPlayers(this.opponent(player.team));
    const nearest = opponents
      .filter((opponent) => opponent.role !== "GK")
      .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
    const pressure = nearest ? Math.hypot(nearest.x - player.x, nearest.z - player.z) : 99;

    if (player.aiTimer <= 0) {
      player.aiTimer = config.reaction * (0.75 + Math.random() * 0.65);
      if (goalDistance < 27 && Math.abs(player.x) < 28 && Math.random() < config.shot) {
        this.performShot(player, 0.62 + Math.random() * 0.35, false);
        return;
      }
      const passChance = pressure < 4.5 ? 0.78 : config.pass;
      if (Math.random() < passChance) {
        const through = goalDistance > 24 && Math.random() > 0.58;
        const target = this.findPassTarget(player, through, false);
        if (target) {
          this.performPass(player, target, through, false);
          return;
        }
      }
      if (Math.random() < 0.34) player.aiLane *= -1;
    }

    let targetX = player.x * 0.72 + player.aiLane * 7;
    if (nearest && pressure < 5) {
      const awayFromOpponent = player.x >= nearest.x ? 1 : -1;
      targetX = player.x + awayFromOpponent * 7;
    }
    targetX = clamp(targetX, -29, 29);
    const speed = 6.15 * config.speed * player.speedFactor;
    this.moveToward(player, targetX, goalZ, speed, dt);
  }

  private updateAIOffBall(player: Player, dt: number, chaseIds: Set<number>) {
    const dir = directionFor(player.team);
    const owner = this.ball.owner !== null ? this.players[this.ball.owner] : null;
    let targetX: number;
    let targetZ: number;
    let speed = 5.4 * player.speedFactor;

    if (this.ball.owner === null && this.ball.pass?.targetId === player.id) {
      targetX = this.ball.x + this.ball.vx * 0.32;
      targetZ = this.ball.z + this.ball.vz * 0.32;
      speed = 6.5 * player.speedFactor;
    } else if (this.ball.owner === null && chaseIds.has(player.id)) {
      targetX = this.ball.x + this.ball.vx * 0.22;
      targetZ = this.ball.z + this.ball.vz * 0.22;
      speed = 6.3 * player.speedFactor;
    } else if (owner && owner.team !== player.team && chaseIds.has(player.id)) {
      targetX = owner.x + owner.vx * 0.18;
      targetZ = owner.z + owner.vz * 0.18;
      speed = 6.15 * player.speedFactor * (player.team === "away" ? DIFFICULTY[this.options.difficulty].speed : 0.98);
    } else {
      const inPossession = owner?.team === player.team;
      const attackingShift = inPossession ? dir * 8 : 0;
      targetX = player.baseX * 0.82 + this.ball.x * 0.2;
      targetZ = player.baseZ * 0.73 + this.ball.z * 0.53 + attackingShift;
      if (inPossession && player.role === "FW") {
        targetZ += dir * 8;
        targetX = player.baseX * 0.55 + Math.sign(player.baseX || 1) * 4;
      }
      targetX = clamp(targetX, -30, 30);
      targetZ = clamp(targetZ, -47, 47);
    }
    this.moveToward(player, targetX, targetZ, speed, dt);
  }

  private updateGoalkeeper(player: Player, dt: number) {
    const dir = directionFor(player.team);
    const goalZ = -dir * 52.5;
    const baseZ = goalZ + dir * 2.2;
    const ballNear = Math.abs(this.ball.z - goalZ) < 23;
    let targetX = ballNear ? clamp(this.ball.x * 0.72, -6.2, 6.2) : clamp(this.ball.x * 0.25, -3.5, 3.5);
    let targetZ = baseZ;

    if (this.ball.owner === null && Math.abs(this.ball.z - goalZ) < 9 && Math.abs(this.ball.x) < 13) {
      targetX = this.ball.x;
      targetZ = this.ball.z;
    }
    this.moveToward(player, targetX, targetZ, 5.4 * player.speedFactor, dt);

    if (this.ball.owner === player.id) {
      player.gkHold += dt;
      if (player.gkHold > 0.85) {
        const target = this.findPassTarget(player, false, false);
        if (target) this.performPass(player, target, false, false);
        player.gkHold = 0;
      }
    } else {
      player.gkHold = 0;
    }
  }

  private getChasers(team: TeamSide) {
    const players = this.teamPlayers(team).filter((player) => player.role !== "GK");
    const targetX = this.ball.owner !== null ? this.players[this.ball.owner].x : this.ball.x;
    const targetZ = this.ball.owner !== null ? this.players[this.ball.owner].z : this.ball.z;
    const sorted = [...players].sort((a, b) => Math.hypot(a.x - targetX, a.z - targetZ) - Math.hypot(b.x - targetX, b.z - targetZ));
    return new Set(sorted.slice(0, 2).map((player) => player.id));
  }

  private updatePlayers(dt: number) {
    const homeChasers = this.getChasers("home");
    const awayChasers = this.getChasers("away");
    for (const player of this.players) {
      player.aiTimer -= dt;
      player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
      player.kickCooldown = Math.max(0, player.kickCooldown - dt);
      if (player.role === "GK") {
        this.updateGoalkeeper(player, dt);
      } else if (player.id === this.controlledId && player.team === "home") {
        this.updateUser(player, dt);
      } else if (this.ball.owner === player.id) {
        this.updateAIWithBall(player, dt);
      } else {
        this.updateAIOffBall(player, dt, player.team === "home" ? homeChasers : awayChasers);
      }
    }
    this.resolvePlayerSpacing();
    this.resolveAutomaticTackles(dt);
  }

  private resolvePlayerSpacing() {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const distance = Math.hypot(dx, dz);
        if (distance > 0.001 && distance < 0.72) {
          const push = (0.72 - distance) * 0.5;
          const nx = dx / distance;
          const nz = dz / distance;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }
  }

  private resolveAutomaticTackles(dt: number) {
    if (this.ball.owner === null) return;
    const owner = this.players[this.ball.owner];
    if (owner.role === "GK") return;
    const opponents = this.teamPlayers(this.opponent(owner.team));
    for (const defender of opponents) {
      if (defender.role === "GK" || defender.tackleCooldown > 0) continue;
      const distance = Math.hypot(defender.x - owner.x, defender.z - owner.z);
      if (distance > 1.12) continue;
      const isUser = defender.id === this.controlledId;
      const rate = isUser ? 0.72 : defender.team === "away" ? DIFFICULTY[this.options.difficulty].tackle : 0.34;
      if (Math.random() < rate * dt) {
        this.tryTackle(defender, owner, false);
        if (this.ball.owner !== owner.id) break;
      }
    }
  }

  private tryManualTackle(slide: boolean) {
    const player = this.controlled;
    if (!player || player.tackleCooldown > 0) return;
    player.tackleCooldown = slide ? 1.05 : 0.62;
    if (this.ball.owner === null) return;
    const owner = this.players[this.ball.owner];
    if (owner.team === player.team) return;
    const distance = Math.hypot(player.x - owner.x, player.z - owner.z);
    if (distance < (slide ? 2.15 : 1.65)) {
      this.tryTackle(player, owner, true, slide);
    } else {
      this.notify(slide ? "Slide tackle missed" : "Too far to challenge", 0.9);
    }
  }

  private tryTackle(defender: Player, owner: Player, manual: boolean, slide = false) {
    const distance = Math.hypot(defender.x - owner.x, defender.z - owner.z);
    let chance = 0.76 - distance * 0.23 + (manual ? 0.13 : 0) + (slide ? 0.07 : 0);
    if (defender.team === "away") chance -= (1 - DIFFICULTY[this.options.difficulty].tackle) * 0.18;
    chance = clamp(chance, 0.16, 0.9);
    if (Math.random() < chance) {
      this.ball.owner = defender.id;
      this.ball.pass = null;
      this.ball.lastTouch = defender.team;
      this.ball.lastKicker = null;
      this.ball.kickAge = 0;
      const key = defender.team === "home" ? "homeTackles" : "awayTackles";
      this.stats[key] += 1;
      if (defender.team === "home") this.setControlled(defender.id);
      else this.setControlled(this.closestHomeFieldPlayer()?.id ?? this.controlledId);
      this.sound.tackle();
      this.notify(`${defender.name.split(" ")[1]} wins the ball`, 1.4);
    } else if (manual) {
      this.sound.tackle();
      this.notify(slide ? "Beaten by the dribble" : "Challenge missed", 1.1);
    }
    defender.tackleCooldown = Math.max(defender.tackleCooldown, slide ? 1.05 : 0.65);
  }

  private findPassTarget(passer: Player, through: boolean, fromUser: boolean) {
    const dir = directionFor(passer.team);
    const input = this.getMoveInput();
    const candidates = this.teamPlayers(passer.team).filter((player) => player.id !== passer.id && player.role !== "GK");
    let best: Player | null = null;
    let bestScore = -Infinity;
    for (const target of candidates) {
      const dx = target.x - passer.x;
      const dz = target.z - passer.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 3 || distance > (through ? 46 : 38)) continue;
      const forward = (target.z - passer.z) * dir;
      if (through && (forward < 1 || target.role === "DF")) continue;
      const nearestOpponent = Math.min(
        ...this.teamPlayers(this.opponent(passer.team)).map((opponent) => Math.hypot(opponent.x - target.x, opponent.z - target.z)),
      );
      let score = nearestOpponent * 0.22 - Math.abs(distance - (through ? 25 : 16)) * 0.12 + forward * 0.19;
      if (fromUser && input.active) {
        const alignment = (dx / distance) * input.x + (dz / distance) * input.z;
        score += alignment * 5.5;
        if (alignment < -0.25) score -= 5;
      }
      if (through) score += forward * 0.26 + (target.role === "FW" ? 2.2 : 0);
      if (target.role === "GK") score -= 8;
      if (score > bestScore) {
        bestScore = score;
        best = target;
      }
    }
    return best;
  }

  private performPass(passer: Player, target: Player, through: boolean, fromUser: boolean) {
    const dir = directionFor(passer.team);
    const leadTime = through ? 0.72 : 0.34;
    let targetX = target.x + target.vx * leadTime;
    let targetZ = target.z + target.vz * leadTime;
    if (through) targetZ += dir * (4.5 + Math.random() * 2.5);
    const dx = targetX - passer.x;
    const dz = targetZ - passer.z;
    const distance = Math.max(1, Math.hypot(dx, dz));
    const speed = clamp(17 + distance * 0.42 + (through ? 2.1 : 0), 18, 29);
    const travelTime = distance / speed;
    const startX = passer.x + (dx / distance) * 0.72;
    const startZ = passer.z + (dz / distance) * 0.72;

    this.ball.owner = null;
    this.ball.x = startX;
    this.ball.z = startZ;
    this.ball.y = 0.24;
    this.ball.vx = dx / travelTime;
    this.ball.vz = dz / travelTime;
    this.ball.vy = distance > 31 && !through ? 3.8 : 0;
    this.ball.pass = { team: passer.team, targetId: target.id, through, fromUser };
    this.ball.lastKicker = passer.id;
    this.ball.kickAge = 0;
    this.ball.lastTouch = passer.team;
    passer.kickCooldown = 0.32;
    passer.aiTimer = 0.75;
    const passKey = passer.team === "home" ? "homePasses" : "awayPasses";
    this.stats[passKey] += 1;
    if (distance > 28 || through) this.sound.kick(0.42);
    else this.sound.pass();
    if (fromUser) {
      this.setControlled(target.id);
      this.notify(through ? `Through ball · ${target.name}` : `Pass · ${target.name}`, 1.25);
    }
  }

  private performShot(shooter: Player, power: number, fromUser: boolean) {
    const dir = directionFor(shooter.team);
    const goalZ = dir * 53.3;
    const input = this.getMoveInput();
    let targetX: number;
    if (fromUser) targetX = clamp(shooter.x * 0.18 + input.x * 4.6, -6.55, 6.55);
    else targetX = (Math.random() > 0.5 ? 1 : -1) * (2.1 + Math.random() * 4.25);
    const targetY = 0.55 + power * 1.25 + Math.random() * 0.22;
    const dx = targetX - shooter.x;
    const dz = goalZ - shooter.z;
    const distance = Math.max(2, Math.hypot(dx, dz));
    const speed = 23 + power * 12;
    const travelTime = distance / speed;
    const gravity = 9.81;

    this.ball.owner = null;
    this.ball.x = shooter.x + (dx / distance) * 0.8;
    this.ball.z = shooter.z + (dz / distance) * 0.8;
    this.ball.y = 0.35;
    this.ball.vx = dx / travelTime;
    this.ball.vz = dz / travelTime;
    this.ball.vy = (targetY - this.ball.y + 0.5 * gravity * travelTime * travelTime) / travelTime;
    this.ball.pass = null;
    this.ball.lastKicker = shooter.id;
    this.ball.kickAge = 0;
    this.ball.lastTouch = shooter.team;
    shooter.kickCooldown = 0.55;
    shooter.aiTimer = 0.8;
    const shotKey = shooter.team === "home" ? "homeShots" : "awayShots";
    this.stats[shotKey] += 1;
    this.charging = false;
    this.charge = 0;
    this.sound.kick(power);
    if (fromUser) this.notify(power > 0.82 ? "Power shot!" : "Shot away", 1.1);
  }

  private receiveBall(player: Player) {
    this.ball.owner = player.id;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.y = 0.23;
    this.ball.kickAge = 0;
    if (this.ball.pass && this.ball.pass.team === player.team) {
      const key = player.team === "home" ? "homeCompletedPasses" : "awayCompletedPasses";
      this.stats[key] += 1;
    } else if (this.ball.pass && this.ball.pass.team !== player.team) {
      this.notify(`${player.team === "home" ? this.options.homeTeam.short : this.options.awayTeam.short} intercept the pass`, 1.2);
    }
    this.ball.pass = null;
    this.ball.lastTouch = player.team;
    if (player.team === "home" && player.role !== "GK") this.setControlled(player.id);
    if (player.role === "GK") player.gkHold = 0;
    this.updateBallOwner();
  }

  private tryReceiveBall() {
    if (this.ball.owner !== null || this.ball.kickAge < 0.13 || this.ball.y > 1.03) return;
    let best: Player | null = null;
    let bestDistance = Infinity;
    for (const player of this.players) {
      if (player.id === this.ball.lastKicker && this.ball.kickAge < 0.34) continue;
      const distance = Math.hypot(player.x - this.ball.x, player.z - this.ball.z);
      const intended = this.ball.pass?.targetId === player.id;
      const radius = player.role === "GK" ? 1.4 : intended ? 1.25 : 0.73;
      if (distance < radius && distance < bestDistance) {
        best = player;
        bestDistance = distance;
      }
    }
    if (best) this.receiveBall(best);
  }

  private updateGoalkeeperSave() {
    if (this.ball.owner !== null || this.ball.kickAge < 0.12) return;
    const saveConfig = DIFFICULTY[this.options.difficulty];
    for (const keeper of this.players.filter((player) => player.role === "GK")) {
      const dir = directionFor(keeper.team);
      const movingTowardGoal = this.ball.vz * -dir > 4;
      const distance = Math.hypot(keeper.x - this.ball.x, keeper.z - this.ball.z);
      if (movingTowardGoal && distance < 1.55 && this.ball.y < 2.35) {
        const chance = keeper.team === "away" ? saveConfig.save : 0.69;
        if (Math.random() < chance) {
          this.ball.owner = keeper.id;
          keeper.gkHold = 0;
          this.ball.vx = this.ball.vy = this.ball.vz = 0;
          this.ball.pass = null;
          this.ball.lastTouch = keeper.team;
          this.notify(`${keeper.name.split(" ")[1]} makes the save`, 1.4);
        } else {
          this.ball.vx += (Math.random() - 0.5) * 12;
          this.ball.vy = 2.8 + Math.random() * 2;
          this.ball.vz *= -0.28;
          this.ball.lastTouch = keeper.team;
        }
        break;
      }
    }
  }

  private updateBall(dt: number) {
    if (this.ball.owner !== null) {
      this.updateBallOwner();
      return;
    }
    this.ball.kickAge += dt;
    this.ball.vy -= 9.81 * dt;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;
    if (this.ball.y <= 0.22) {
      this.ball.y = 0.22;
      if (this.ball.vy < -0.4) this.ball.vy = -this.ball.vy * 0.42;
      else this.ball.vy = 0;
      const friction = Math.exp(-0.62 * dt);
      this.ball.vx *= friction;
      this.ball.vz *= friction;
    } else {
      const drag = Math.exp(-0.055 * dt);
      this.ball.vx *= drag;
      this.ball.vz *= drag;
    }
    this.updateGoalkeeperSave();
    if (this.ball.owner === null) this.tryReceiveBall();
    if (this.ball.owner === null) this.checkBallBounds();
  }

  private updateBallOwner() {
    if (this.ball.owner === null) return;
    const owner = this.players[this.ball.owner];
    const speed = Math.hypot(owner.vx, owner.vz);
    const offset = speed > 7.4 ? 0.94 : 0.72;
    this.ball.x = owner.x + Math.sin(owner.rotation) * offset;
    this.ball.z = owner.z + Math.cos(owner.rotation) * offset;
    this.ball.y = 0.23;
    this.ball.vx = owner.vx;
    this.ball.vz = owner.vz;
    this.ball.vy = 0;
  }

  private checkBallBounds() {
    if (Math.abs(this.ball.x) > 34.5) {
      const restartTeam = this.opponent(this.ball.lastTouch);
      this.setRestart("Throw-in", restartTeam, clamp(this.ball.x, -33.6, 33.6), clamp(this.ball.z, -51.5, 51.5));
      return;
    }
    if (Math.abs(this.ball.z) <= 52.7) return;
    const atAwayGoal = this.ball.z < 0;
    if (Math.abs(this.ball.x) <= 7.32 && this.ball.y <= 2.44) {
      this.scoreGoal(atAwayGoal ? "home" : "away");
      return;
    }
    if (atAwayGoal) {
      if (this.ball.lastTouch === "home") this.setRestart("Goal kick", "away", 0, -47.5);
      else this.setRestart("Corner", "home", this.ball.x > 0 ? 33.2 : -33.2, -51.5);
    } else {
      if (this.ball.lastTouch === "away") this.setRestart("Goal kick", "home", 0, 47.5);
      else this.setRestart("Corner", "away", this.ball.x > 0 ? 33.2 : -33.2, 51.5);
    }
  }

  private setRestart(kind: string, team: TeamSide, x: number, z: number) {
    const candidates = this.teamPlayers(team).filter((player) => kind === "Goal kick" ? player.role === "GK" : player.role !== "GK");
    const player = [...candidates].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    player.x = clamp(x, -33, 33);
    player.z = clamp(z, -51, 51);
    player.vx = player.vz = 0;
    this.ball.owner = player.id;
    this.ball.x = player.x;
    this.ball.z = player.z;
    this.ball.y = 0.23;
    this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.ball.pass = null;
    this.ball.lastTouch = team;
    this.ball.lastKicker = null;
    this.ball.kickAge = 0;
    if (team === "home") this.setControlled(player.id);
    this.notify(`${kind} · ${team === "home" ? this.options.homeTeam.short : this.options.awayTeam.short}`, 1.7);
    this.updateBallOwner();
  }

  private scoreGoal(team: TeamSide) {
    if (team === "home") this.homeScore += 1;
    else this.awayScore += 1;
    this.goalTeam = team;
    this.phase = "goal";
    this.phaseTimer = 3.8;
    this.charging = false;
    this.charge = 0;
    this.sound.goal();
    this.emitHud();
  }

  private endMatch() {
    this.phase = "fulltime";
    this.matchTime = this.options.duration;
    this.charging = false;
    this.charge = 0;
    this.sound.whistle(true);
    const totalPossession = this.stats.homePossession + this.stats.awayPossession;
    const result: MatchResult = {
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      homeShots: this.stats.homeShots,
      awayShots: this.stats.awayShots,
      possessionHome: totalPossession > 0 ? Math.round((this.stats.homePossession / totalPossession) * 100) : 50,
      homePasses: this.stats.homePasses,
      awayPasses: this.stats.awayPasses,
      homeCompletedPasses: this.stats.homeCompletedPasses,
      awayCompletedPasses: this.stats.awayCompletedPasses,
      homeTackles: this.stats.homeTackles,
      awayTackles: this.stats.awayTackles,
    };
    this.callbacks.onFullTime(result);
    this.emitHud();
  }

  private updatePlayerModels(dt: number) {
    for (const player of this.players) {
      const speed = Math.hypot(player.vx, player.vz);
      const stride = Math.min(1, speed / 6);
      const cycle = this.elapsed * (7.5 + speed * 0.65) + player.animOffset;
      player.model.leftLeg.rotation.x = Math.sin(cycle) * 0.72 * stride;
      player.model.rightLeg.rotation.x = -Math.sin(cycle) * 0.72 * stride;
      player.model.leftArm.rotation.x = -Math.sin(cycle) * 0.55 * stride;
      player.model.rightArm.rotation.x = Math.sin(cycle) * 0.55 * stride;
      player.model.group.position.set(player.x, Math.abs(Math.sin(cycle)) * 0.035 * stride, player.z);
      player.model.group.rotation.y = player.rotation;
      player.model.indicator.position.y = 2.72 + Math.sin(this.elapsed * 4) * 0.09;
      player.model.indicator.rotation.y += dt * 2;
      const ringScale = 1 + Math.sin(this.elapsed * 5) * 0.06;
      player.model.ring.scale.setScalar(ringScale);
    }
  }

  private updateCamera(dt: number, immediate = false) {
    const focusX = this.phase === "kickoff" ? 0 : this.ball.x * 0.42;
    const focusZ = this.phase === "kickoff" ? 0 : this.ball.z * 0.84;
    const desired = new THREE.Vector3(focusX * 0.38, 40, focusZ + 31);
    const desiredLook = new THREE.Vector3(focusX, 0, focusZ - 5.5);
    const amount = immediate ? 1 : 1 - Math.exp(-3.5 * dt);
    this.camera.position.lerp(desired, amount);
    this.lookTarget.lerp(desiredLook, amount);
    this.camera.lookAt(this.lookTarget);
  }

  private updateBallModel(dt: number) {
    this.ballModel.position.set(this.ball.x, this.ball.y, this.ball.z);
    const rotation = Math.hypot(this.ball.vx, this.ball.vz) * dt * 2.3;
    this.ballModel.children[0].rotation.x += rotation;
    this.ballModel.children[0].rotation.z -= rotation * 0.55;
    this.ballModel.children[1].rotation.copy(this.ballModel.children[0].rotation);
    this.ballShadow.position.y = -this.ball.y + 0.035;
    const shadowScale = clamp(1.35 - this.ball.y * 0.24, 0.55, 1.25);
    this.ballShadow.scale.setScalar(shadowScale);
    (this.ballShadow.material as THREE.MeshBasicMaterial).opacity = clamp(0.28 - this.ball.y * 0.05, 0.07, 0.28);
  }

  private emitHud() {
    const controlled = this.controlled;
    const totalPossession = this.stats.homePossession + this.stats.awayPossession;
    const banner = this.phase === "kickoff"
      ? "KICK OFF"
      : this.phase === "goal"
        ? "GOAL!"
        : this.phase === "fulltime"
          ? "FULL TIME"
          : "";
    const bannerSub = this.phase === "kickoff"
      ? `${this.kickoffTeam === "home" ? this.options.homeTeam.name : this.options.awayTeam.name} to start`
      : this.phase === "goal"
        ? `${this.goalTeam === "home" ? this.options.homeTeam.name : this.options.awayTeam.name} score`
        : this.phase === "fulltime"
          ? `${this.options.homeTeam.short} ${this.homeScore} — ${this.awayScore} ${this.options.awayTeam.short}`
          : "";
    const snapshots: PlayerSnapshot[] = this.players.map((player) => ({
      id: player.id,
      x: player.x,
      z: player.z,
      team: player.team,
      controlled: player.id === this.controlledId,
    }));
    const state: HudState = {
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      clock: formatClock((this.matchTime / this.options.duration) * 90 * 60),
      phase: this.phase,
      banner,
      bannerSub,
      toast: this.toastTimer > 0 ? this.toast : "",
      controlledName: controlled?.name ?? "Select a player",
      controlledNumber: controlled?.number ?? 0,
      controlledRole: controlled?.role ?? "MF",
      stamina: controlled?.stamina ?? 100,
      shotPower: this.charging ? this.charge : 0,
      possessionHome: totalPossession > 0 ? Math.round((this.stats.homePossession / totalPossession) * 100) : 50,
      homeShots: this.stats.homeShots,
      awayShots: this.stats.awayShots,
      players: snapshots,
      ball: { x: this.ball.x, z: this.ball.z },
      paused: this.paused,
    };
    this.callbacks.onHud(state);
  }

  private pollGamepad() {
    const pad = navigator.getGamepads?.()[0];
    if (!pad) {
      this.gamepadMove.x = this.gamepadMove.z = 0;
      return;
    }
    const x = Math.abs(pad.axes[0] ?? 0) > 0.16 ? pad.axes[0] : 0;
    const z = Math.abs(pad.axes[1] ?? 0) > 0.16 ? pad.axes[1] : 0;
    this.gamepadMove.x = x;
    this.gamepadMove.z = z;
    const pressed = (index: number) => Boolean(pad.buttons[index]?.pressed);
    const justPressed = (index: number) => pressed(index) && !this.gamepadButtons[index];
    if (!this.paused && this.phase === "playing") {
      if (justPressed(0)) this.actionPass();
      if (justPressed(1)) this.actionThrough();
      if (justPressed(3)) this.switchPlayer();
      if (justPressed(2)) this.startShot();
      if (!pressed(2) && this.gamepadButtons[2]) this.releaseShot();
    }
    if (justPressed(9) && this.phase !== "fulltime") this.callbacks.onPauseToggle();
    this.gamepadButtons = pad.buttons.map((button) => button.pressed);
    this.gamepadSprint = Boolean(pad.buttons[5]?.pressed || pad.buttons[7]?.pressed);
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.pollGamepad();
    if (this.toastTimer > 0) this.toastTimer -= dt;

    if (this.phase === "kickoff") {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = "playing";
        this.sound.whistle();
        this.notify("Match underway", 1.3);
      }
    } else if (this.phase === "goal") {
      this.phaseTimer -= dt;
      this.updateBall(dt);
      if (this.phaseTimer <= 0) this.resetKickoff(this.opponent(this.goalTeam));
    } else if (this.phase === "playing") {
      this.matchTime += dt;
      if (this.matchTime >= this.options.duration) {
        this.endMatch();
      } else {
        if (this.ball.owner !== null) {
          const possessionTeam = this.players[this.ball.owner].team;
          if (possessionTeam === "home") this.stats.homePossession += dt;
          else this.stats.awayPossession += dt;
        }
        if (this.charging) {
          this.charge = Math.min(1, this.charge + dt / 1.12);
          if (this.charge >= 1) this.releaseShot();
        }
        this.updatePlayers(dt);
        this.updateBall(dt);
      }
    }

    this.updatePlayerModels(dt);
    this.updateBallModel(dt);
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.emitHud();
      this.hudTimer = 0.07;
    }
  }

  private animate = () => {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.034);
    if (!this.paused && this.phase !== "fulltime") this.update(dt);
    else {
      this.elapsed += dt * 0.25;
      this.updatePlayerModels(dt);
      this.updateBallModel(dt);
    }
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.sound.dispose();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material?.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function optionsSeed(value: string) {
  return [...value].reduce((sum, character) => sum + character.charCodeAt(0), 0);
}
