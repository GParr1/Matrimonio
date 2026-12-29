import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Play, RotateCcw, Trophy } from 'lucide-react';
import { GAME_SCORE_LIMITS } from '../../config/gamesConfig';
import { playGameSound } from '../../utils/gameAudio';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type ItemKind = 'lemon' | 'bergamot' | 'olive' | 'zagara' | 'chili';

interface FallingItem {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
  r: number;
  vy: number;
  rot: number;
  vrot: number;
}

interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CitrusCatchGameProps {
  bestScore: number;
  onFinishGame: (score: number) => void;
  muted: boolean;
}

const LOGICAL_W = 720;
const LOGICAL_H = 440;
const ROUND_SECONDS = 45;
const MAX_LIVES = 3;

const ITEM_META: Record<ItemKind, { points: number; label: string }> = {
  lemon: { points: 15, label: '+15' },
  olive: { points: 20, label: '+20' },
  bergamot: { points: 30, label: '+30' },
  zagara: { points: 45, label: '+45' },
  chili: { points: 0, label: '-1 vita' },
};

function drawItem(ctx: CanvasRenderingContext2D, item: FallingItem) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);

  if (item.kind === 'lemon') {
    ctx.fillStyle = '#F2C94C';
    ctx.strokeStyle = '#9E7312';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, item.r, item.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tiny highlight + leaf
    ctx.fillStyle = '#FFF3C4';
    ctx.beginPath();
    ctx.ellipse(-item.r * 0.25, -item.r * 0.2, item.r * 0.3, item.r * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2E4420';
    ctx.beginPath();
    ctx.ellipse(item.r * 0.8, -item.r * 0.28, 7, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'bergamot') {
    ctx.fillStyle = '#D9B63A';
    ctx.strokeStyle = '#6B5812';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, item.r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2E4420';
    ctx.beginPath();
    ctx.ellipse(3, -item.r * 0.92, 7, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'olive') {
    ctx.fillStyle = '#4E6B33';
    ctx.strokeStyle = '#243518';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, item.r * 0.65, item.r * 0.86, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8FB06E';
    ctx.beginPath();
    ctx.ellipse(-3, -5, 3, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'zagara') {
    // Golden orange blossom
    ctx.fillStyle = '#FCF9F1';
    ctx.strokeStyle = '#C48F1A';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -item.r * 0.56, item.r * 0.34, item.r * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#E8C15A';
    ctx.beginPath();
    ctx.arc(0, 0, item.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Red Calabrian chili pepper
    ctx.fillStyle = '#B2261B';
    ctx.strokeStyle = '#6B120C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -item.r * 0.9);
    ctx.quadraticCurveTo(item.r * 0.95, -item.r * 0.3, item.r * 0.2, item.r * 0.95);
    ctx.quadraticCurveTo(-item.r * 0.55, item.r * 0.35, -4, -item.r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Green stem
    ctx.strokeStyle = '#2E4420';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, -item.r * 0.85);
    ctx.quadraticCurveTo(-6, -item.r * 1.25, 2, -item.r * 1.28);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAmphoraBasket(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number) {
  const half = width / 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Soft shadow on ground
  ctx.fillStyle = 'rgba(16, 50, 78, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 26, half * 0.88, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic body (cobalt blue + gold rim)
  ctx.fillStyle = '#194B73';
  ctx.strokeStyle = '#0E2940';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-half * 0.86, -12);
  ctx.lineTo(half * 0.86, -12);
  ctx.quadraticCurveTo(half * 0.72, 24, half * 0.42, 24);
  ctx.lineTo(-half * 0.42, 24);
  ctx.quadraticCurveTo(-half * 0.72, 24, -half * 0.86, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold meander stripe
  ctx.fillStyle = '#E8C15A';
  ctx.fillRect(-half * 0.72, -1, half * 1.44, 6);
  ctx.fillStyle = '#10324E';
  for (let x = -half * 0.65; x < half * 0.62; x += 14) {
    ctx.fillRect(x, 0.5, 6, 3);
  }

  // Wide rim
  ctx.fillStyle = '#FCF9F1';
  ctx.strokeStyle = '#C48F1A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-half, -20, width, 11, 5);
  ctx.fill();
  ctx.stroke();

  // Handles
  ctx.strokeStyle = '#C48F1A';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-half * 0.78, 3, 10, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(half * 0.78, 3, 10, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  ctx.restore();
}

export function CitrusCatchGame({ bestScore, onFinishGame, muted }: CitrusCatchGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [lastFinalScore, setLastFinalScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const stateRef = useRef({
    basketX: LOGICAL_W / 2,
    basketW: 96,
    targetX: null as number | null,
    keys: { left: false, right: false },
    items: [] as FallingItem[],
    popups: [] as FloatingPopup[],
    nextId: 1,
    spawnTimer: 0,
    elapsed: 0,
    score: 0,
    lives: MAX_LIVES,
    active: false,
  });

  const endGame = useCallback(
    (finalScore: number) => {
      const clamped = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, Math.max(0, Math.floor(finalScore)));
      stateRef.current.active = false;
      setLastFinalScore(clamped);
      setIsNewRecord(clamped > bestScore && clamped > 0);
      setGameState('GAME_OVER');
      playGameSound('gameover', muted);
      if (clamped > 0) {
        onFinishGame(clamped);
      }
    },
    [bestScore, muted, onFinishGame]
  );

  const renderScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    grad.addColorStop(0, '#D7E8F3');
    grad.addColorStop(0.68, '#F6EFE0');
    grad.addColorStop(1, '#E8DAC0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle Ionian sun
    ctx.fillStyle = 'rgba(232, 193, 90, 0.28)';
    ctx.beginPath();
    ctx.arc(585, 86, 52, 0, Math.PI * 2);
    ctx.fill();

    // Distant hills
    ctx.fillStyle = '#C9D6BC';
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_H - 90);
    ctx.quadraticCurveTo(200, LOGICAL_H - 145, 420, LOGICAL_H - 95);
    ctx.quadraticCurveTo(580, LOGICAL_H - 60, LOGICAL_W, LOGICAL_H - 110);
    ctx.lineTo(LOGICAL_W, LOGICAL_H);
    ctx.lineTo(0, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    // Ground terrace
    ctx.fillStyle = '#DFC99D';
    ctx.fillRect(0, LOGICAL_H - 54, LOGICAL_W, 54);
    ctx.fillStyle = '#C48F1A';
    ctx.fillRect(0, LOGICAL_H - 54, LOGICAL_W, 3);

    // Items
    for (const item of stateRef.current.items) {
      drawItem(ctx, item);
    }

    // Amphora basket
    drawAmphoraBasket(ctx, stateRef.current.basketX, LOGICAL_H - 72, stateRef.current.basketW);

    // Floating popups
    for (const p of stateRef.current.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = 'bold 17px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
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
      basketX: LOGICAL_W / 2,
      basketW: 96,
      targetX: null,
      keys: { left: false, right: false },
      items: [],
      popups: [],
      nextId: 1,
      spawnTimer: 0.25,
      elapsed: 0,
      score: 0,
      lives: MAX_LIVES,
      active: true,
    };
    setScore(0);
    setLives(MAX_LIVES);
    setTimeLeft(ROUND_SECONDS);
    setIsNewRecord(false);
    lastTimeRef.current = performance.now();
    setGameState('PLAYING');
  }, []);

  // Draw idle frame
  useEffect(() => {
    const ctx = setupCanvas();
    if (ctx) renderScene(ctx);
  }, [renderScene, setupCanvas, gameState]);

  // Main animation loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const tick = (now: number) => {
      const ctx = setupCanvas();
      if (!ctx || !stateRef.current.active) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      const st = stateRef.current;

      st.elapsed += dt;
      const remaining = Math.max(0, ROUND_SECONDS - st.elapsed);
      setTimeLeft(Math.ceil(remaining));
      if (remaining <= 0) {
        renderScene(ctx);
        endGame(st.score);
        return;
      }

      // Basket movement
      const speed = 470;
      const half = st.basketW / 2;
      if (st.keys.left) {
        st.basketX -= speed * dt;
        st.targetX = null;
      }
      if (st.keys.right) {
        st.basketX += speed * dt;
        st.targetX = null;
      }
      if (st.targetX !== null) {
        const diff = st.targetX - st.basketX;
        st.basketX += diff * Math.min(1, dt * 14);
      }
      st.basketX = Math.max(half + 10, Math.min(LOGICAL_W - half - 10, st.basketX));

      // Spawn logic (slightly faster as round progresses)
      const progress = st.elapsed / ROUND_SECONDS;
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        const roll = Math.random();
        let kind: ItemKind = 'lemon';
        if (roll < 0.24 + progress * 0.08) kind = 'chili';
        else if (roll < 0.36) kind = 'zagara';
        else if (roll < 0.56) kind = 'bergamot';
        else if (roll < 0.78) kind = 'olive';

        st.items.push({
          id: st.nextId++,
          kind,
          x: 34 + Math.random() * (LOGICAL_W - 68),
          y: -24,
          r: kind === 'zagara' ? 19 : kind === 'chili' ? 17 : 18,
          vy: 155 + progress * 125 + Math.random() * 65,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3.2,
        });
        st.spawnTimer = Math.max(0.32, 0.78 - progress * 0.32);
      }

      // Update items & check collisions
      const catchTop = LOGICAL_H - 96;
      const catchBottom = LOGICAL_H - 58;
      const nextItems: FallingItem[] = [];
      let scoreChanged = false;
      let livesChanged = false;

      for (const item of st.items) {
        item.y += item.vy * dt;
        item.rot += item.vrot * dt;

        const insideX = Math.abs(item.x - st.basketX) <= half + item.r * 0.45;
        const insideY = item.y + item.r >= catchTop && item.y - item.r <= catchBottom;

        if (insideX && insideY) {
          if (item.kind === 'chili') {
            st.lives = Math.max(0, st.lives - 1);
            livesChanged = true;
            playGameSound('hit', muted);
            st.popups.push({
              id: st.nextId++,
              x: item.x,
              y: catchTop - 6,
              text: '-1 vita',
              color: '#9E2118',
              life: 1,
            });
          } else {
            const pts = ITEM_META[item.kind].points;
            st.score = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, st.score + pts);
            scoreChanged = true;
            playGameSound(item.kind === 'zagara' ? 'bonus' : 'catch', muted);
            st.popups.push({
              id: st.nextId++,
              x: item.x,
              y: catchTop - 6,
              text: `+${pts}`,
              color: item.kind === 'zagara' ? '#6B4A08' : '#2E4420',
              life: 1,
            });
          }
          continue;
        }

        if (item.y < LOGICAL_H + 36) {
          nextItems.push(item);
        }
      }
      st.items = nextItems;

      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y - 42 * dt, life: p.life - dt * 1.4 }))
        .filter((p) => p.life > 0);

      if (scoreChanged) setScore(st.score);
      if (livesChanged) setLives(st.lives);

      renderScene(ctx);

      if (st.lives <= 0) {
        endGame(st.score);
        return;
      }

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
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        stateRef.current.keys.left = true;
        e.preventDefault();
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        stateRef.current.keys.right = true;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        stateRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        stateRef.current.keys.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState]);

  const movePointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    stateRef.current.targetX = x;
  };

  return (
    <div className="space-y-4">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CDB88E]/70">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#194B73] leading-tight">Raccolta Agrumi</h2>
          <p className="text-xs sm:text-sm text-[#4E4536]">
            Limoni +15 · Olive +20 · Bergamotti +30 · Zagara +45 · Evita i peperoncini
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 tabular-nums shrink-0">
          <div className="flex items-center gap-1" aria-label={`Vite rimaste: ${lives}`}>
            {Array.from({ length: MAX_LIVES }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4 h-4 ${
                  idx < lives ? 'fill-[#9E2118] text-[#9E2118]' : 'text-[#CDB88E]'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          <span className="text-sm font-semibold text-[#10324E]">
            {timeLeft}s
          </span>
          <span className="text-sm font-semibold text-[#2E4420]">
            {score} pt
          </span>
          <span className="text-xs text-[#6B4A08] inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{bestScore}</span>
          </span>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#C48F1A] bg-[#F6EFE0] select-none touch-none">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          className="w-full h-auto block cursor-ew-resize"
          onPointerDown={(e) => {
            if (gameState === 'PLAYING') movePointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (gameState === 'PLAYING' && (e.buttons > 0 || e.pointerType === 'touch' || e.pointerType === 'mouse')) {
              movePointer(e.clientX);
            }
          }}
        />

        {gameState === 'TITLE_MENU' && (
          <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/62 sm:flex sm:items-center sm:justify-center">
            <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
              <p className="font-serif text-2xl sm:text-3xl text-[#194B73]">Pronti alla raccolta?</p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                Trascina l’anfora con il dito o usa i tasti sinistra/destra. Hai 45 secondi per raccogliere agrumi e olive evitando i peperoncini.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 sm:mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer min-h-[44px]"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Inizia partita</span>
              </button>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/68 sm:flex sm:items-center sm:justify-center">
            <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
              <p className="font-classical text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#6B4A08]">
                {isNewRecord ? 'Nuovo record personale' : 'Partita conclusa'}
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
                <span>Gioca ancora</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Direction Buttons */}
      {gameState === 'PLAYING' && (
        <div className="grid grid-cols-2 gap-3 sm:hidden">
          <button
            type="button"
            aria-label="Sposta a sinistra"
            onPointerDown={() => { stateRef.current.keys.left = true; }}
            onPointerUp={() => { stateRef.current.keys.left = false; }}
            onPointerLeave={() => { stateRef.current.keys.left = false; }}
            onPointerCancel={() => { stateRef.current.keys.left = false; }}
            className="py-4 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[50px]"
          >
            Sinistra
          </button>
          <button
            type="button"
            aria-label="Sposta a destra"
            onPointerDown={() => { stateRef.current.keys.right = true; }}
            onPointerUp={() => { stateRef.current.keys.right = false; }}
            onPointerLeave={() => { stateRef.current.keys.right = false; }}
            onPointerCancel={() => { stateRef.current.keys.right = false; }}
            className="py-4 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[50px]"
          >
            Destra
          </button>
        </div>
      )}
    </div>
  );
}
