import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Maximize2, Play, RotateCcw, Trophy } from 'lucide-react';
import type { RunnerCharacter } from '../../types/wedding';
import { GAME_SCORE_LIMITS } from '../../config/gamesConfig';
import { WEDDING_IMAGES } from '../../config/weddingConfig';
import { playGameSound } from '../../utils/gameAudio';
import {
  drawCaricatureCharacterBody,
  getCaricatureBodySrc,
  useCaricatureImages,
} from './caricatureSprites';
import { isMobileViewport, MobileFullscreenStage } from './MobileFullscreenStage';

type GameState = 'TITLE_MENU' | 'COUNTDOWN' | 'PLAYING' | 'GAME_OVER';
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
// Ground aligns seamlessly with the hand-inked promenade band inside corsa_calabria_bg.webp (~82% down)
const GROUND_Y = 326;
const PLAYER_X = 104;
const GRAVITY = 2080;
const JUMP_VY = -755;

function useCorsaBackdrop() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    let cancelled = false;
    const bg = new Image();
    bg.decoding = 'async';
    bg.onload = () => {
      if (!cancelled) setImg(bg);
    };
    bg.src = WEDDING_IMAGES.corsaBg;
    return () => {
      cancelled = true;
    };
  }, []);
  return img;
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  character: RunnerCharacter,
  x: number,
  feetY: number,
  ducking: boolean,
  stridePhase: number,
  inAir: boolean,
  headImg: HTMLImageElement | null
) {
  // Grounded soft watercolor contact shadow
  const airRatio = Math.max(0.25, 1 - (GROUND_Y - feetY) / 180);
  ctx.save();
  ctx.fillStyle = `rgba(38, 30, 20, ${0.22 * airRatio})`;
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 3, 24 * airRatio, 6 * airRatio, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCaricatureCharacterBody(ctx, character, x, feetY, {
    ducking,
    stridePhase,
    inAir,
    headImg,
    bodyScale: 1.06,
  });
}

/**
 * Hand-inked Mediterranean watercolor obstacles matching the storybook backdrop & colorized caricatures.
 */
function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft ground shadow for ground obstacles
  if (obs.kind !== 'seagull') {
    ctx.fillStyle = 'rgba(38, 30, 20, 0.16)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w / 2, GROUND_Y + 2, obs.w * 0.56, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (obs.kind === 'amphora') {
    const cx = obs.x + obs.w / 2;
    // Handles
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - obs.w * 0.32, obs.y + obs.h * 0.35, 7, Math.PI * 0.45, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + obs.w * 0.32, obs.y + obs.h * 0.35, 7, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
    // Body
    const g = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.w, obs.y);
    g.addColorStop(0, '#D4834D');
    g.addColorStop(0.55, '#BF6737');
    g.addColorStop(1, '#8C4321');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#2B1B11';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, obs.y + obs.h * 0.6, obs.w * 0.44, obs.h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ceramic blue band
    ctx.fillStyle = '#194B73';
    ctx.fillRect(cx - obs.w * 0.4, obs.y + obs.h * 0.55, obs.w * 0.8, 7);
    ctx.fillStyle = '#F3D27A';
    ctx.fillRect(cx - obs.w * 0.38, obs.y + obs.h * 0.57, obs.w * 0.76, 2);
    // Neck & rim
    ctx.fillStyle = '#C9723F';
    ctx.fillRect(cx - 7, obs.y + 3, 14, obs.h * 0.25);
    ctx.strokeRect(cx - 7, obs.y + 3, 14, obs.h * 0.25);
    ctx.fillStyle = '#E8C15A';
    ctx.fillRect(cx - 10, obs.y, 20, 6);
    ctx.strokeRect(cx - 10, obs.y, 20, 6);
  } else if (obs.kind === 'cactus') {
    // Hand-inked watercolor Calabrian fico d'India
    ctx.strokeStyle = '#1F2A16';
    ctx.lineWidth = 2;
    // Main pad
    ctx.fillStyle = '#6C8E46';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.5, obs.y + obs.h * 0.68, 12.5, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Left pad
    ctx.fillStyle = '#7DA052';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.22, obs.y + obs.h * 0.34, 9.5, 12.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Right pad
    ctx.fillStyle = '#5D7D3A';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.78, obs.y + obs.h * 0.36, 9.5, 12.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tiny prickles
    ctx.fillStyle = '#2A361C';
    ctx.fillRect(obs.x + obs.w * 0.45, obs.y + obs.h * 0.58, 2, 2);
    ctx.fillRect(obs.x + obs.w * 0.55, obs.y + obs.h * 0.72, 2, 2);
    // Warm orange-red fruits
    ctx.fillStyle = '#D95D2B';
    ctx.beginPath();
    ctx.arc(obs.x + obs.w * 0.2, obs.y + obs.h * 0.14, 4.5, 0, Math.PI * 2);
    ctx.arc(obs.x + obs.w * 0.8, obs.y + obs.h * 0.15, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (obs.kind === 'cake') {
    // Hand-inked 2-tier ivory & gold wedding cake
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#FDF6E7';
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y + obs.h * 0.5, obs.w, obs.h * 0.5, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(obs.x + 7, obs.y + obs.h * 0.16, obs.w - 14, obs.h * 0.36, 4);
    ctx.fill();
    ctx.stroke();
    // Gold ribbon bands
    ctx.fillStyle = '#E8C15A';
    ctx.fillRect(obs.x + 1, obs.y + obs.h * 0.58, obs.w - 2, 5);
    ctx.fillRect(obs.x + 8, obs.y + obs.h * 0.24, obs.w - 16, 4);
    // Tiny Calabrian crimson heart topper
    ctx.fillStyle = '#A8261B';
    ctx.beginPath();
    ctx.arc(obs.x + obs.w / 2 - 2.5, obs.y + 7, 3.5, 0, Math.PI * 2);
    ctx.arc(obs.x + obs.w / 2 + 2.5, obs.y + 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hand-inked watercolor Ionian seagull (duck underneath!)
    const wing = Math.sin(obs.wingPhase) * 10;
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2;
    ctx.strokeStyle = '#194B73';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy + wing);
    ctx.quadraticCurveTo(cx - 8, cy - 11, cx, cy);
    ctx.quadraticCurveTo(cx + 8, cy - 11, cx + 21, cy + wing);
    ctx.stroke();
    ctx.fillStyle = '#FCF9F1';
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 11, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8C15A';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 1);
    ctx.lineTo(cx - 19, cy + 2);
    ctx.lineTo(cx - 10, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function CharacterBadgeAvatar({ character }: { character: RunnerCharacter }) {
  return (
    <img
      src={getCaricatureBodySrc(character)}
      alt={`Caricatura di ${character === 'giovanni' ? 'Giovanni' : 'Alma'}`}
      width={40}
      height={52}
      className="w-10 h-12 object-contain shrink-0 drop-shadow-xs"
    />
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
  const caricatureImages = useCaricatureImages();
  const backdropImg = useCorsaBackdrop();
  const caricatureRef = useRef(caricatureImages);
  const backdropRef = useRef(backdropImg);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [countdown, setCountdown] = useState(3);
  const [character, setCharacter] = useState<RunnerCharacter>(initialCharacter);
  const [score, setScore] = useState(0);
  const [lastFinalScore, setLastFinalScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  useEffect(() => {
    caricatureRef.current = caricatureImages;
  }, [caricatureImages]);

  useEffect(() => {
    backdropRef.current = backdropImg;
  }, [backdropImg]);

  const stateRef = useRef({
    y: GROUND_Y,
    vy: 0,
    ducking: false,
    stride: 0,
    speed: 315,
    distance: 0,
    bonus: 0,
    scroll: 0,
    obstacles: [] as Obstacle[],
    lemons: [] as BonusLemon[],
    spawnTimer: 1.0,
    lemonTimer: 1.9,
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

  const handleCloseFullscreen = useCallback(() => {
    setFullscreenOpen(false);
    if (stateRef.current.active) {
      const current = Math.floor(stateRef.current.distance) + stateRef.current.bonus;
      endGame(current);
    } else if (gameState === 'COUNTDOWN') {
      setGameState('TITLE_MENU');
    }
  }, [endGame, gameState]);

  const renderScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const st = stateRef.current;
    const bg = backdropRef.current;

    if (bg && bg.complete && bg.naturalWidth > 0) {
      // Seamless mirrored panorama tile so scrolling never shows a seam
      const tileW = (bg.naturalWidth / bg.naturalHeight) * LOGICAL_H;
      const offset = ((st.scroll * 0.48) % (tileW * 2) + tileW * 2) % (tileW * 2);
      const startTile = Math.floor(offset / tileW);
      let drawX = -(offset % tileW);
      let idx = startTile;
      while (drawX < LOGICAL_W) {
        ctx.save();
        if (idx % 2 === 1) {
          ctx.translate(drawX + tileW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(bg, 0, 0, tileW + 1, LOGICAL_H);
        } else {
          ctx.drawImage(bg, drawX, 0, tileW + 1, LOGICAL_H);
        }
        ctx.restore();
        drawX += tileW;
        idx += 1;
      }
    } else {
      // Warm watercolor fallback while loading / jsdom
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#BDD9EB');
      sky.addColorStop(0.65, '#EBF2F6');
      sky.addColorStop(1, '#F8F2E4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, GROUND_Y);
      ctx.fillStyle = '#E8DAC0';
      ctx.fillRect(0, GROUND_Y, LOGICAL_W, LOGICAL_H - GROUND_Y);
      ctx.fillStyle = '#C48F1A';
      ctx.fillRect(0, GROUND_Y, LOGICAL_W, 3);
    }

    // Subtle ground speed pebbles so the running pace reads crisply
    ctx.fillStyle = 'rgba(138, 102, 46, 0.34)';
    for (let i = 0; i < 12; i++) {
      const px = ((i * 70 - st.scroll) % (LOGICAL_W + 70) + (LOGICAL_W + 70)) % (LOGICAL_W + 70) - 25;
      ctx.fillRect(px, GROUND_Y + 9 + (i % 2) * 9, 12 + (i % 3) * 4, 2.5);
    }

    // Bonus golden lemons
    for (const lemon of st.lemons) {
      if (lemon.collected) continue;
      ctx.save();
      ctx.translate(lemon.x, lemon.y);
      ctx.fillStyle = '#F7D24C';
      ctx.strokeStyle = '#6E4E0A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 9.5, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3E5F29';
      ctx.beginPath();
      ctx.ellipse(9, -7, 5, 2.6, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Obstacles
    for (const obs of st.obstacles) {
      drawObstacle(ctx, obs);
    }

    // Full-body colorized caricature player
    drawCharacter(
      ctx,
      st.character,
      PLAYER_X,
      st.y,
      st.ducking,
      st.stride,
      st.y < GROUND_Y - 1,
      caricatureRef.current[st.character]
    );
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
      active: false,
      character,
    };
    setScore(0);
    setIsNewRecord(false);
    setCountdown(3);
    if (isMobileViewport()) {
      setFullscreenOpen(true);
    }
    playGameSound('bonus', muted);
    setGameState('COUNTDOWN');
  }, [character, muted]);

  // 3-second countdown before the race begins
  useEffect(() => {
    if (gameState !== 'COUNTDOWN') return;
    const timer = window.setTimeout(() => {
      if (countdown > 1) {
        playGameSound('bonus', muted);
        setCountdown((prev) => prev - 1);
      } else {
        stateRef.current.active = true;
        lastTimeRef.current = performance.now();
        playGameSound('jump', muted);
        setGameState('PLAYING');
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, gameState, muted]);

  // Redraw preview when state/character/assets change
  useEffect(() => {
    const ctx = setupCanvas();
    if (ctx) renderScene(ctx);
  }, [character, gameState, countdown, caricatureImages, backdropImg, fullscreenOpen, renderScene, setupCanvas]);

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
      st.stride += dt * (st.speed * 0.042);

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
            y: GROUND_Y - 72,
            w: 44,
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
          y: GROUND_Y - (Math.random() > 0.45 ? 96 : 44),
          collected: false,
        });
        st.lemonTimer = 2.6 + Math.random() * 2.2;
      }

      // Forgiving hitbox tuned for full-body caricature
      const pTop = st.y - (st.ducking ? 46 : 74);
      const pBottom = st.y - 6;
      const pLeft = PLAYER_X - 13;
      const pRight = PLAYER_X + 13;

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

      st.lemons = st.lemons
        .map((l) => ({ ...l, x: l.x - st.speed * dt }))
        .filter((l) => !l.collected && l.x > -30);

      for (const l of st.lemons) {
        if (l.x + 13 > pLeft && l.x - 13 < pRight && l.y + 11 > pTop && l.y - 11 < pBottom) {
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

  const canvasElement = (
    <canvas
      ref={canvasRef}
      width={LOGICAL_W}
      height={LOGICAL_H}
      className={
        fullscreenOpen
          ? 'max-w-full max-h-full w-auto h-full aspect-[700/390] block cursor-pointer rounded-lg border border-[#C48F1A]/60'
          : 'w-full h-auto block cursor-pointer'
      }
      onPointerDown={() => {
        if (gameState === 'PLAYING') triggerJump();
      }}
    />
  );

  const touchControls = gameState === 'PLAYING' ? (
    <div className={fullscreenOpen ? 'flex items-center justify-between gap-4' : 'grid grid-cols-2 gap-3 sm:hidden'}>
      <button
        type="button"
        aria-label="Salta"
        onPointerDown={() => triggerJump()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#194B73] border border-[#F3D27A]/40 text-[#F8F2E4] font-semibold text-sm active:bg-[#10324E] touch-none min-h-[48px] ${
          fullscreenOpen ? 'px-8 py-2.5 flex-1 max-w-[200px]' : 'py-4 min-h-[50px]'
        }`}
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
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[48px] ${
          fullscreenOpen ? 'px-8 py-2.5 flex-1 max-w-[200px]' : 'py-4 min-h-[50px]'
        }`}
      >
        <ArrowDown className="w-4 h-4" aria-hidden="true" />
        <span>Abbassa</span>
      </button>
    </div>
  ) : null;

  const countdownOverlay = (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center text-center select-none pointer-events-none"
    >
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#FCF9F1]/95 border-4 border-[#C48F1A] shadow-xl flex items-center justify-center">
        <span className="font-serif text-5xl sm:text-6xl font-bold text-[#194B73] tabular-nums leading-none">
          {countdown}
        </span>
      </div>
      <p className="mt-3 px-4 py-1 rounded-full bg-[#10324E]/85 text-[#F3D27A] text-xs font-semibold tracking-[0.18em] uppercase">
        Preparati…
      </p>
    </div>
  );

  const gameOverCard = (
    <div className="max-w-md w-full mx-auto bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 sm:p-6 text-center shadow-lg">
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
        className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold hover:bg-[#213217] transition-colors cursor-pointer min-h-[44px]"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        <span>Corri ancora</span>
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CDB88E]/70">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#194B73] leading-tight">
            Corsa degli Sposi
          </h2>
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

      {/* Character Selector + Optional Fullscreen Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <span className="text-xs font-medium text-[#4E4536]">Personaggio:</span>
          <div className="inline-flex items-center gap-1.5 sm:gap-2 p-1 rounded-xl bg-[#EFE5CE] border border-[#CDB88E] w-full sm:w-auto">
            {(['giovanni', 'alma'] as const).map((char) => {
              const active = character === char;
              return (
                <button
                  key={char}
                  type="button"
                  disabled={gameState === 'PLAYING' || gameState === 'COUNTDOWN'}
                  onClick={() => handleChooseCharacter(char)}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                      : 'text-[#4E4536] hover:text-[#10324E]'
                  }`}
                >
                  <CharacterBadgeAvatar character={char} />
                  <span>{char === 'giovanni' ? 'Giovanni' : 'Alma'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#194B73] border border-[#CDB88E] bg-[#F8F2E4] hover:border-[#194B73] cursor-pointer sm:hidden"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Schermo intero</span>
        </button>
      </div>

      {/* Inline Canvas Container (hidden visually while mounted inside MobileFullscreenStage) */}
      {!fullscreenOpen && (
        <>
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#C48F1A] bg-[#DFEEF7] select-none touch-none">
            {canvasElement}

            {gameState === 'TITLE_MENU' && (
              <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/45 sm:flex sm:items-center sm:justify-center">
                <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
                  <p className="font-serif text-2xl sm:text-3xl text-[#194B73]">
                    Corri con {character === 'giovanni' ? 'Giovanni' : 'Alma'}
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                    Tocca lo schermo o premi Spazio / Freccia Su per saltare. Usa Abbassa per passare sotto i gabbiani. Su smartphone si apre a schermo intero orizzontale.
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

            {gameState === 'COUNTDOWN' && (
              <div className="absolute inset-0 bg-[#10324E]/30 flex items-center justify-center p-4">
                {countdownOverlay}
              </div>
            )}

            {gameState === 'GAME_OVER' && (
              <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/62 sm:flex sm:items-center sm:justify-center">
                {gameOverCard}
              </div>
            )}
          </div>

          {touchControls}
        </>
      )}

      {/* Mobile Full-Screen Horizontal Play Stage */}
      <MobileFullscreenStage
        open={fullscreenOpen}
        onClose={handleCloseFullscreen}
        title="Corsa degli Sposi"
        hud={
          <>
            <span className="font-semibold text-[#F3D27A]">{score} pt</span>
            <span className="text-[#F8F2E4]/80">Rec: {Math.max(bestScore, score)}</span>
          </>
        }
        controls={gameState === 'PLAYING' ? touchControls : undefined}
      >
        {canvasElement}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#10324E]/55 flex items-center justify-center p-4">
            <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 text-center max-w-sm w-full shadow-xl">
              <p className="font-serif text-2xl text-[#194B73]">
                Corri con {character === 'giovanni' ? 'Giovanni' : 'Alma'}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold min-h-[44px]"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Inizia corsa</span>
              </button>
            </div>
          </div>
        )}
        {gameState === 'COUNTDOWN' && (
          <div className="absolute inset-0 bg-[#10324E]/35 flex items-center justify-center p-4">
            {countdownOverlay}
          </div>
        )}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#10324E]/65 flex items-center justify-center p-4">
            {gameOverCard}
          </div>
        )}
      </MobileFullscreenStage>
    </div>
  );
}
