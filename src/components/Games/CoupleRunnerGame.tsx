import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Play, RotateCcw, Trophy } from 'lucide-react';
import type { RunnerCharacter } from '../../types/wedding';
import { GAME_SCORE_LIMITS } from '../../config/gamesConfig';
import { playGameSound } from '../../utils/gameAudio';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type ObstacleKind = 'amphora' | 'cactus' | 'cake' | 'seagull';

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  wingPhase: number;
}

interface BonusLemon {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

interface CoupleRunnerGameProps {
  bestScore: number;
  initialCharacter: RunnerCharacter;
  onSelectCharacter: (char: RunnerCharacter) => void;
  onFinishGame: (score: number, character: RunnerCharacter) => void;
  muted: boolean;
}

const LOGICAL_W = 700;
const LOGICAL_H = 390;
const GROUND_Y = 322;
const PLAYER_X = 92;
const GRAVITY = 2100;
const JUMP_VY = -740;

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  character: RunnerCharacter,
  x: number,
  feetY: number,
  ducking: boolean,
  stridePhase: number,
  inAir: boolean
) {
  ctx.save();
  ctx.translate(x, feetY);

  const swing = inAir ? 0.35 : Math.sin(stridePhase) * 0.65;
  const hScale = ducking ? 0.66 : 1;

  // Ground shadow
  if (feetY >= GROUND_Y - 1) {
    ctx.fillStyle = 'rgba(16, 50, 78, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(1, hScale);

  if (character === 'giovanni') {
    // Legs (dark navy trousers)
    ctx.strokeStyle = '#10324E';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(-4 + swing * 16, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -22);
    ctx.lineTo(4 - swing * 16, -2);
    ctx.stroke();

    // Jacket torso
    ctx.fillStyle = '#194B73';
    ctx.beginPath();
    ctx.roundRect(-13, -52, 26, 33, 6);
    ctx.fill();

    // White shirt triangle + burgundy bow tie
    ctx.fillStyle = '#FCF9F1';
    ctx.beginPath();
    ctx.moveTo(-6, -51);
    ctx.lineTo(6, -51);
    ctx.lineTo(0, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9E2118';
    ctx.fillRect(-5, -50, 10, 4);

    // Pocket square gold
    ctx.fillStyle = '#E8C15A';
    ctx.fillRect(5, -40, 5, 4);

    // Arms
    ctx.strokeStyle = '#194B73';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(8, -46);
    ctx.lineTo(14 + swing * 9, -31);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#F2C9A5';
    ctx.beginPath();
    ctx.arc(0, -64, 12, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#2B2118';
    ctx.beginPath();
    ctx.arc(-1, -67, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-12, -68, 5, 6);

    // Eye & smile
    ctx.fillStyle = '#1F1B14';
    ctx.beginPath();
    ctx.arc(5, -64, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Alma (La Sposa): flowing veil + ivory wedding gown + bouquet
    // Flowing veil
    ctx.fillStyle = 'rgba(252, 249, 241, 0.85)';
    ctx.strokeStyle = '#D9C8A6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -73);
    ctx.quadraticCurveTo(-24 - Math.sin(stridePhase) * 5, -62, -32, -40);
    ctx.quadraticCurveTo(-18, -46, -6, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoes peaking under gown
    ctx.strokeStyle = '#C48F1A';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.lineTo(-3 + swing * 12, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, -12);
    ctx.lineTo(5 - swing * 12, -2);
    ctx.stroke();

    // Wedding gown A-line
    ctx.fillStyle = '#FCF9F1';
    ctx.strokeStyle = '#CDB88E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-8, -51);
    ctx.lineTo(8, -51);
    ctx.quadraticCurveTo(18, -22, 16, -6);
    ctx.lineTo(-18, -6);
    ctx.quadraticCurveTo(-14, -22, -8, -51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold waist sash
    ctx.fillStyle = '#E8C15A';
    ctx.fillRect(-9, -39, 18, 4);

    // Small bouquet of zagara & olive
    ctx.fillStyle = '#2E4420';
    ctx.beginPath();
    ctx.arc(14, -38, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C94C';
    ctx.beginPath();
    ctx.arc(16, -40, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCF9F1';
    ctx.beginPath();
    ctx.arc(12, -41, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#F4CEAD';
    ctx.beginPath();
    ctx.arc(0, -64, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Dark wavy hair + tiny golden headband
    ctx.fillStyle = '#3B281B';
    ctx.beginPath();
    ctx.arc(-2, -67, 12, Math.PI * 0.85, Math.PI * 2.05);
    ctx.fill();
    ctx.strokeStyle = '#C48F1A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -64, 11.5, Math.PI * 1.15, Math.PI * 1.75);
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#1F1B14';
    ctx.beginPath();
    ctx.arc(5, -64, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle) {
  ctx.save();
  if (obs.kind === 'amphora') {
    const cx = obs.x + obs.w / 2;
    ctx.fillStyle = '#B86A3C';
    ctx.strokeStyle = '#6E3B1E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, obs.y + obs.h * 0.56, obs.w * 0.44, obs.h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#194B73';
    ctx.fillRect(cx - obs.w * 0.4, obs.y + obs.h * 0.52, obs.w * 0.8, 6);
    ctx.fillStyle = '#B86A3C';
    ctx.fillRect(cx - 7, obs.y, 14, obs.h * 0.24);
    ctx.fillStyle = '#C48F1A';
    ctx.fillRect(cx - 10, obs.y, 20, 5);
  } else if (obs.kind === 'cactus') {
    // Calabrian fico d'India
    ctx.fillStyle = '#3C5B27';
    ctx.strokeStyle = '#213416';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.5, obs.y + obs.h * 0.68, 12, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.24, obs.y + obs.h * 0.34, 9, 12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.78, obs.y + obs.h * 0.36, 9, 12, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Prickly pear fruit
    ctx.fillStyle = '#D14F28';
    ctx.beginPath();
    ctx.arc(obs.x + obs.w * 0.22, obs.y + obs.h * 0.14, 4, 0, Math.PI * 2);
    ctx.arc(obs.x + obs.w * 0.78, obs.y + obs.h * 0.15, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'cake') {
    // Mini 2-tier wedding cake obstacle
    ctx.fillStyle = '#FCF9F1';
    ctx.strokeStyle = '#CDB88E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y + obs.h * 0.48, obs.w, obs.h * 0.52, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(obs.x + 8, obs.y + obs.h * 0.14, obs.w - 16, obs.h * 0.36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8C15A';
    ctx.fillRect(obs.x, obs.y + obs.h * 0.56, obs.w, 4);
    ctx.fillRect(obs.x + 8, obs.y + obs.h * 0.22, obs.w - 16, 4);
    // Tiny cake topper hearts
    ctx.fillStyle = '#9E2118';
    ctx.beginPath();
    ctx.arc(obs.x + obs.w / 2, obs.y + 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Flying seagull (duck to pass underneath!)
    const wing = Math.sin(obs.wingPhase) * 9;
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2;
    ctx.strokeStyle = '#194B73';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + wing);
    ctx.quadraticCurveTo(cx - 8, cy - 10, cx, cy);
    ctx.quadraticCurveTo(cx + 8, cy - 10, cx + 20, cy + wing);
    ctx.stroke();
    ctx.fillStyle = '#FCF9F1';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E8C15A';
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy);
    ctx.lineTo(cx - 17, cy + 2);
    ctx.lineTo(cx - 10, cy + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function CharacterBadgeSvg({ character }: { character: RunnerCharacter }) {
  return (
    <svg viewBox="0 0 48 56" className="w-9 h-10 shrink-0" aria-hidden="true">
      {character === 'giovanni' ? (
        <>
          <rect x="13" y="25" width="22" height="23" rx="5" fill="#194B73" />
          <polygon points="19,25 29,25 24,38" fill="#FCF9F1" />
          <rect x="20" y="26" width="8" height="3.5" fill="#9E2118" />
          <circle cx="24" cy="14" r="9.5" fill="#F2C9A5" />
          <path d="M14.5 13a9.5 9.5 0 0 1 19 0" fill="#2B2118" />
          <circle cx="27.5" cy="14" r="1.4" fill="#1F1B14" />
        </>
      ) : (
        <>
          <path d="M18 11 C8 18, 6 29, 10 38 L17 28 Z" fill="#FCF9F1" stroke="#CDB88E" />
          <path d="M18 25 L30 25 L37 49 L11 49 Z" fill="#FCF9F1" stroke="#CDB88E" strokeWidth="1.5" />
          <rect x="16" y="33" width="16" height="3" fill="#E8C15A" />
          <circle cx="24" cy="14" r="9.5" fill="#F4CEAD" />
          <path d="M14.5 13a9.5 9.5 0 0 1 19 0" fill="#3B281B" />
          <circle cx="27.5" cy="14" r="1.4" fill="#1F1B14" />
        </>
      )}
    </svg>
  );
}

export function CoupleRunnerGame({
  bestScore,
  initialCharacter,
  onSelectCharacter,
  onFinishGame,
  muted,
}: CoupleRunnerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [character, setCharacter] = useState<RunnerCharacter>(initialCharacter);
  const [score, setScore] = useState(0);
  const [lastFinalScore, setLastFinalScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const stateRef = useRef({
    y: GROUND_Y,
    vy: 0,
    ducking: false,
    stride: 0,
    speed: 310,
    distance: 0,
    bonus: 0,
    scroll: 0,
    obstacles: [] as Obstacle[],
    lemons: [] as BonusLemon[],
    spawnTimer: 1.1,
    lemonTimer: 2.0,
    nextId: 1,
    active: false,
    character: initialCharacter,
  });

  useEffect(() => {
    stateRef.current.character = character;
  }, [character]);

  const handleChooseCharacter = (char: RunnerCharacter) => {
    setCharacter(char);
    stateRef.current.character = char;
    onSelectCharacter(char);
  };

  const triggerJump = useCallback(() => {
    const st = stateRef.current;
    if (!st.active) return;
    if (st.y >= GROUND_Y - 2) {
      st.vy = JUMP_VY;
      st.ducking = false;
      playGameSound('jump', muted);
    }
  }, [muted]);

  const endGame = useCallback(
    (finalScore: number) => {
      const clamped = Math.min(GAME_SCORE_LIMITS.maxRunnerScore, Math.max(0, Math.floor(finalScore)));
      stateRef.current.active = false;
      setLastFinalScore(clamped);
      setIsNewRecord(clamped > bestScore && clamped > 0);
      setGameState('GAME_OVER');
      playGameSound('gameover', muted);
      if (clamped > 0) {
        onFinishGame(clamped, stateRef.current.character);
      }
    },
    [bestScore, muted, onFinishGame]
  );

  const renderScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const st = stateRef.current;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#BDD9EB');
    sky.addColorStop(0.6, '#EBF2F6');
    sky.addColorStop(1, '#F8F2E4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, GROUND_Y);

    // Sun
    ctx.fillStyle = '#F3D27A';
    ctx.beginPath();
    ctx.arc(630, 74, 34, 0, Math.PI * 2);
    ctx.fill();

    // Sea horizon band
    ctx.fillStyle = '#7AA7C7';
    ctx.fillRect(0, GROUND_Y - 58, LOGICAL_W, 24);
    ctx.fillStyle = 'rgba(252,249,241,0.45)';
    for (let i = 0; i < 10; i++) {
      const wx = ((i * 95 - st.scroll * 0.25) % (LOGICAL_W + 95) + (LOGICAL_W + 95)) % (LOGICAL_W + 95) - 45;
      ctx.fillRect(wx, GROUND_Y - 49 + (i % 2) * 5, 34, 2);
    }

    // Parallax Doric columns silhouettes
    ctx.fillStyle = '#E5DAC3';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 230 - st.scroll * 0.3) % (LOGICAL_W + 230) + (LOGICAL_W + 230)) % (LOGICAL_W + 230) - 60;
      ctx.fillRect(cx, GROUND_Y - 96, 14, 62);
      ctx.fillRect(cx - 4, GROUND_Y - 101, 22, 6);
    }

    // Rolling Calabrian hills
    ctx.fillStyle = '#A7BC92';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= LOGICAL_W + 40; x += 40) {
      const h = 34 + Math.sin((x + st.scroll * 0.45) * 0.011) * 14;
      ctx.lineTo(x, GROUND_Y - h);
    }
    ctx.lineTo(LOGICAL_W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Ground path
    ctx.fillStyle = '#E8DAC0';
    ctx.fillRect(0, GROUND_Y, LOGICAL_W, LOGICAL_H - GROUND_Y);
    ctx.fillStyle = '#C48F1A';
    ctx.fillRect(0, GROUND_Y, LOGICAL_W, 3);

    // Scrolling pebbles
    ctx.fillStyle = '#C4B18E';
    for (let i = 0; i < 14; i++) {
      const px = ((i * 62 - st.scroll) % (LOGICAL_W + 62) + (LOGICAL_W + 62)) % (LOGICAL_W + 62) - 20;
      ctx.fillRect(px, GROUND_Y + 14 + (i % 3) * 11, 14 + (i % 2) * 8, 3);
    }

    // Bonus lemons
    for (const lemon of st.lemons) {
      if (lemon.collected) continue;
      ctx.fillStyle = '#F2C94C';
      ctx.strokeStyle = '#9E7312';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(lemon.x, lemon.y, 12, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Obstacles
    for (const obs of st.obstacles) {
      drawObstacle(ctx, obs);
    }

    // Player
    drawCharacter(ctx, st.character, PLAYER_X, st.y, st.ducking, st.stride, st.y < GROUND_Y - 1);
  }, []);

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== LOGICAL_W * dpr || canvas.height !== LOGICAL_H * dpr) {
      canvas.width = LOGICAL_W * dpr;
      canvas.height = LOGICAL_H * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }, []);

  const startGame = useCallback(() => {
    stateRef.current = {
      y: GROUND_Y,
      vy: 0,
      ducking: false,
      stride: 0,
      speed: 315,
      distance: 0,
      bonus: 0,
      scroll: 0,
      obstacles: [],
      lemons: [],
      spawnTimer: 1.0,
      lemonTimer: 1.9,
      nextId: 1,
      active: true,
      character,
    };
    setScore(0);
    setIsNewRecord(false);
    lastTimeRef.current = performance.now();
    setGameState('PLAYING');
  }, [character]);

  // Draw preview frame whenever character changes or game resets
  useEffect(() => {
    const ctx = setupCanvas();
    if (ctx) renderScene(ctx);
  }, [character, gameState, renderScene, setupCanvas]);

  // Main game loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let lastDisplayedScore = -1;
    const tick = (now: number) => {
      const ctx = setupCanvas();
      if (!ctx || !stateRef.current.active) return;

      const dt = Math.min(0.045, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      const st = stateRef.current;

      st.speed = Math.min(640, st.speed + dt * 11.5);
      st.scroll += st.speed * dt;
      st.distance += st.speed * dt * 0.06;
      st.stride += dt * (st.speed * 0.045);

      // Gravity & jump
      st.vy += GRAVITY * dt;
      st.y += st.vy * dt;
      if (st.y >= GROUND_Y) {
        st.y = GROUND_Y;
        st.vy = 0;
      }

      // Spawn obstacles
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        const allowSeagull = st.distance > 40;
        const roll = Math.random();
        let obs: Obstacle;
        if (allowSeagull && roll > 0.78) {
          obs = {
            id: st.nextId++,
            kind: 'seagull',
            x: LOGICAL_W + 30,
            y: GROUND_Y - 68,
            w: 42,
            h: 24,
            wingPhase: Math.random() * Math.PI * 2,
          };
        } else if (roll < 0.34) {
          obs = { id: st.nextId++, kind: 'amphora', x: LOGICAL_W + 30, y: GROUND_Y - 46, w: 34, h: 46, wingPhase: 0 };
        } else if (roll < 0.64) {
          obs = { id: st.nextId++, kind: 'cactus', x: LOGICAL_W + 30, y: GROUND_Y - 48, w: 38, h: 48, wingPhase: 0 };
        } else {
          obs = { id: st.nextId++, kind: 'cake', x: LOGICAL_W + 30, y: GROUND_Y - 44, w: 40, h: 44, wingPhase: 0 };
        }
        st.obstacles.push(obs);
        const speedFactor = 315 / st.speed;
        st.spawnTimer = (0.98 + Math.random() * 0.68) * speedFactor + 0.25;
      }

      // Spawn floating bonus lemon
      st.lemonTimer -= dt;
      if (st.lemonTimer <= 0) {
        st.lemons.push({
          id: st.nextId++,
          x: LOGICAL_W + 40,
          y: GROUND_Y - (Math.random() > 0.45 ? 92 : 42),
          collected: false,
        });
        st.lemonTimer = 2.6 + Math.random() * 2.2;
      }

      // Player hitbox (forgiving for fun mobile play)
      const pTop = st.y - (st.ducking ? 40 : 62);
      const pBottom = st.y - 4;
      const pLeft = PLAYER_X - 10;
      const pRight = PLAYER_X + 10;

      // Update obstacles & collide
      st.obstacles = st.obstacles
        .map((o) => ({ ...o, x: o.x - st.speed * dt, wingPhase: o.wingPhase + dt * 11 }))
        .filter((o) => o.x + o.w > -40);

      for (const o of st.obstacles) {
        const hit =
          pRight > o.x + 5 &&
          pLeft < o.x + o.w - 5 &&
          pBottom > o.y + 4 &&
          pTop < o.y + o.h - 4;
        if (hit) {
          renderScene(ctx);
          endGame(Math.floor(st.distance) + st.bonus);
          return;
        }
      }

      // Update bonus lemons
      st.lemons = st.lemons
        .map((l) => ({ ...l, x: l.x - st.speed * dt }))
        .filter((l) => !l.collected && l.x > -30);

      for (const l of st.lemons) {
        if (l.x + 12 > pLeft && l.x - 12 < pRight && l.y + 10 > pTop && l.y - 10 < pBottom) {
          l.collected = true;
          st.bonus += 25;
          playGameSound('bonus', muted);
        }
      }

      const currentScore = Math.min(
        GAME_SCORE_LIMITS.maxRunnerScore,
        Math.floor(st.distance) + st.bonus
      );
      if (currentScore !== lastDisplayedScore) {
        lastDisplayedScore = currentScore;
        setScore(currentScore);
      }

      renderScene(ctx);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [endGame, gameState, muted, renderScene, setupCanvas]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        stateRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        stateRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, triggerJump]);

  return (
    <div className="space-y-4">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CDB88E]/70">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#194B73] leading-tight">Corsa degli Sposi</h2>
          <p className="text-xs sm:text-sm text-[#4E4536]">
            Salta anfore, fichi d’India e torte · Abbassati sotto i gabbiani · Limoni +25 pt
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 tabular-nums shrink-0">
          <span className="text-sm font-semibold text-[#10324E]">
            {character === 'giovanni' ? 'Giovanni' : 'Alma'}
          </span>
          <span className="text-sm font-semibold text-[#2E4420]">{score} pt</span>
          <span className="text-xs text-[#6B4A08] inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{bestScore}</span>
          </span>
        </div>
      </div>

      {/* Character Selector */}
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-3">
        <span className="text-xs font-medium text-[#4E4536]">Personaggio:</span>
        <div className="inline-flex items-center gap-1.5 sm:gap-2 p-1 rounded-xl bg-[#EFE5CE] border border-[#CDB88E] w-full sm:w-auto">
          {(['giovanni', 'alma'] as const).map((char) => {
            const active = character === char;
            return (
              <button
                key={char}
                type="button"
                disabled={gameState === 'PLAYING'}
                onClick={() => handleChooseCharacter(char)}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                    : 'text-[#4E4536] hover:text-[#10324E]'
                }`}
              >
                <CharacterBadgeSvg character={char} />
                <span>{char === 'giovanni' ? 'Giovanni' : 'Alma'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#C48F1A] bg-[#EBF2F6] select-none touch-none">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          className="w-full h-auto block cursor-pointer"
          onPointerDown={() => {
            if (gameState === 'PLAYING') triggerJump();
          }}
        />

        {gameState === 'TITLE_MENU' && (
          <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/55 sm:flex sm:items-center sm:justify-center">
            <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
              <p className="font-serif text-2xl sm:text-3xl text-[#194B73]">
                Corri con {character === 'giovanni' ? 'Giovanni' : 'Alma'}
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                Tocca lo schermo o premi Spazio / Freccia Su per saltare. Usa Abbassa (o Freccia Giù) per passare sotto i gabbiani.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 sm:mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer min-h-[44px]"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Inizia corsa</span>
              </button>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/68 sm:flex sm:items-center sm:justify-center">
            <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
              <p className="font-classical text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#6B4A08]">
                {isNewRecord ? 'Nuovo record personale' : 'Corsa terminata'}
              </p>
              <p className="mt-1.5 font-serif text-4xl sm:text-5xl font-semibold text-[#194B73] tabular-nums">
                {lastFinalScore} pt
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#4E4536] tabular-nums">
                Miglior punteggio: {Math.max(bestScore, lastFinalScore)} pt
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 sm:mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold hover:bg-[#213217] transition-colors cursor-pointer min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Corri ancora</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch Action Buttons */}
      {gameState === 'PLAYING' && (
        <div className="grid grid-cols-2 gap-3 sm:hidden">
          <button
            type="button"
            aria-label="Salta"
            onPointerDown={() => triggerJump()}
            className="inline-flex items-center justify-center gap-2 py-4 rounded-xl bg-[#194B73] text-[#F8F2E4] font-semibold text-sm active:bg-[#10324E] touch-none min-h-[50px]"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
            <span>Salta</span>
          </button>
          <button
            type="button"
            aria-label="Abbassa"
            onPointerDown={() => { stateRef.current.ducking = true; }}
            onPointerUp={() => { stateRef.current.ducking = false; }}
            onPointerLeave={() => { stateRef.current.ducking = false; }}
            onPointerCancel={() => { stateRef.current.ducking = false; }}
            className="inline-flex items-center justify-center gap-2 py-4 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[50px]"
          >
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
            <span>Abbassa</span>
          </button>
        </div>
      )}
    </div>
  );
}
