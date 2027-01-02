import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Play, RotateCcw, Trophy } from 'lucide-react';
import { GAME_SCORE_LIMITS } from '../../config/gamesConfig';
import { WEDDING_IMAGES } from '../../config/weddingConfig';
import { playGameSound } from '../../utils/gameAudio';
import { isMobileViewport, MobileFullscreenStage } from './MobileFullscreenStage';

type GameState = 'TITLE_MENU' | 'COUNTDOWN' | 'PLAYING' | 'GAME_OVER';

interface OliveGate {
  id: number;
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}

interface HeartBonus {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

interface PetalSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface BouquetTossGameProps {
  bestScore: number;
  onFinishGame: (score: number) => void;
  muted: boolean;
}

const LOGICAL_W = 700;
const LOGICAL_H = 390;
const GROUND_Y = 336;
const BOUQUET_X = 165;
const GRAVITY = 1080;
const FLAP_VY = -375;
const GATE_W = 62;
const GATE_GAP = 148;

function drawBouquet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vy: number,
  phase: number,
  bouquetImg: HTMLImageElement | null
) {
  ctx.save();
  ctx.translate(x, y);
  const angle = Math.max(-0.48, Math.min(0.56, vy / 680));
  ctx.rotate(angle);

  if (bouquetImg && bouquetImg.complete && bouquetImg.naturalWidth > 0) {
    // Draw hand-inked watercolor bridal bouquet sprite centered slightly forward so the ribbons stream left
    const drawW = 86;
    const drawH = drawW * (bouquetImg.naturalHeight / bouquetImg.naturalWidth);
    // Slight flutter bob while soaring
    const scaleY = 1 + Math.sin(phase * 1.4) * 0.03;
    ctx.scale(1, scaleY);
    ctx.drawImage(bouquetImg, -drawW * 0.62, -drawH * 0.5, drawW, drawH);
    ctx.restore();
    return;
  }

  // Fallback hand-inked vector bouquet while loading / jsdom
  const wave = Math.sin(phase) * 5;
  ctx.strokeStyle = '#FCF9F1';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.quadraticCurveTo(-24, 14 + wave, -34, 8 - wave * 0.6);
  ctx.stroke();
  ctx.strokeStyle = '#C48F1A';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#4B6B2E';
  ctx.strokeStyle = '#1F2A16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.lineTo(14, -4);
  ctx.lineTo(10, 14);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FCF9F1';
  ctx.strokeStyle = '#8F650D';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-8, 6, 16, 11, 4);
  ctx.fill();
  ctx.stroke();

  const roses = [
    { rx: -9, ry: -6, r: 8, fill: '#FFF9EC' },
    { rx: 0, ry: -10, r: 9, fill: '#FDF3DA' },
    { rx: 10, ry: -5, r: 8, fill: '#FFF9EC' },
    { rx: 4, ry: -1, r: 6.5, fill: '#F7D24C' },
    { rx: -5, ry: 0, r: 6, fill: '#F3D27A' },
  ];
  for (const rose of roses) {
    ctx.fillStyle = rose.fill;
    ctx.strokeStyle = '#2B2118';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(rose.rx, rose.ry, rose.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawOliveGate(ctx: CanvasRenderingContext2D, gate: OliveGate) {
  ctx.save();
  const topH = Math.max(0, gate.gapY - gate.gapH / 2);
  const botY = gate.gapY + gate.gapH / 2;
  const botH = Math.max(0, GROUND_Y - botY);

  const drawColumn = (y: number, h: number, isTop: boolean) => {
    if (h <= 0) return;
    // Terracotta / rustic stone column painted with hand-inked outlines
    const grad = ctx.createLinearGradient(gate.x, 0, gate.x + GATE_W, 0);
    grad.addColorStop(0, '#DFBE93');
    grad.addColorStop(0.5, '#C89D66');
    grad.addColorStop(1, '#9E7442');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#2B1F14';
    ctx.lineWidth = 2.2;
    ctx.fillRect(gate.x + 8, y, GATE_W - 16, h);
    ctx.strokeRect(gate.x + 8, y, GATE_W - 16, h);

    // Olive & lemon garland cap
    const capY = isTop ? y + h - 22 : y;
    ctx.fillStyle = '#4B6B2E';
    ctx.beginPath();
    ctx.roundRect(gate.x, capY, GATE_W, 22, 6);
    ctx.fill();
    ctx.stroke();

    // Small yellow lemons tucked in olive cap
    ctx.fillStyle = '#F7D24C';
    ctx.beginPath();
    ctx.arc(gate.x + 16, capY + 11, 5.5, 0, Math.PI * 2);
    ctx.arc(gate.x + GATE_W - 16, capY + 11, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.arc(gate.x + GATE_W / 2, capY + 11, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawColumn(0, topH, true);
  drawColumn(botY, botH, false);
  ctx.restore();
}

export function BouquetTossGame({ bestScore, onFinishGame, muted }: BouquetTossGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const bouquetRef = useRef<HTMLImageElement | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [countdown, setCountdown] = useState(3);
  const [score, setScore] = useState(0);
  const [gatesPassed, setGatesPassed] = useState(0);
  const [lastFinalScore, setLastFinalScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [bouquetLoaded, setBouquetLoaded] = useState(false);

  useEffect(() => {
    if (typeof Image === 'undefined') return;
    let cancelled = false;
    const bg = new Image();
    bg.decoding = 'async';
    bg.onload = () => {
      if (!cancelled) {
        bgRef.current = bg;
        setBgLoaded(true);
      }
    };
    bg.src = WEDDING_IMAGES.corsaBg;

    const bq = new Image();
    bq.decoding = 'async';
    bq.onload = () => {
      if (!cancelled) {
        bouquetRef.current = bq;
        setBouquetLoaded(true);
      }
    };
    bq.src = WEDDING_IMAGES.bouquetSprite;

    return () => {
      cancelled = true;
    };
  }, []);

  const stateRef = useRef({
    by: 175,
    vy: 0,
    scroll: 0,
    speed: 215,
    distance: 0,
    bonus: 0,
    gatesPassed: 0,
    phase: 0,
    gates: [] as OliveGate[],
    hearts: [] as HeartBonus[],
    sparks: [] as PetalSpark[],
    sparkTimer: 0,
    spawnTimer: 1.0,
    nextId: 1,
    active: false,
  });

  const endGame = useCallback(
    (finalScore: number) => {
      const clamped = Math.min(GAME_SCORE_LIMITS.maxBouquetScore, Math.max(0, Math.floor(finalScore)));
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

  const handleCloseFullscreen = useCallback(() => {
    setFullscreenOpen(false);
    if (stateRef.current.active) {
      endGame(Math.floor(stateRef.current.distance) + stateRef.current.bonus);
    } else if (gameState === 'COUNTDOWN') {
      setGameState('TITLE_MENU');
    }
  }, [endGame, gameState]);

  const triggerFlap = useCallback(() => {
    const st = stateRef.current;
    if (!st.active) return;
    st.vy = FLAP_VY;
    // Burst of delicate gold & blossom petals on each flap
    for (let i = 0; i < 4; i++) {
      st.sparks.push({
        x: BOUQUET_X - 18 + (Math.random() - 0.5) * 14,
        y: st.by + 4 + (Math.random() - 0.5) * 14,
        vx: -80 - Math.random() * 60,
        vy: 15 + (Math.random() - 0.5) * 70,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#F7D24C' : '#FBE4E6',
      });
    }
    playGameSound('jump', muted);
  }, [muted]);

  const renderScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const st = stateRef.current;
    const bg = bgRef.current;

    if (bg && bg.complete && bg.naturalWidth > 0) {
      const tileW = (bg.naturalWidth / bg.naturalHeight) * LOGICAL_H;
      const offset = ((st.scroll * 0.4) % (tileW * 2) + tileW * 2) % (tileW * 2);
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
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#BDD9EB');
      sky.addColorStop(1, '#F8F2E4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, GROUND_Y);
      ctx.fillStyle = '#E8DAC0';
      ctx.fillRect(0, GROUND_Y, LOGICAL_W, LOGICAL_H - GROUND_Y);
    }

    // Olive & lemon garland arches
    for (const gate of st.gates) {
      drawOliveGate(ctx, gate);
    }

    // Floating crimson hearts bonus
    for (const h of st.hearts) {
      if (h.collected) continue;
      ctx.save();
      ctx.translate(h.x, h.y + Math.sin(st.phase + h.id) * 4);
      ctx.fillStyle = '#C92A22';
      ctx.strokeStyle = '#5C110C';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-12, -3, -10, -12, 0, -5);
      ctx.bezierCurveTo(10, -12, 12, -3, 0, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Soft blossom & gold sparkle trail
    for (const sp of st.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // The soaring wedding bouquet
    drawBouquet(ctx, BOUQUET_X, st.by, st.vy, st.phase, bouquetRef.current);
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
      by: 175,
      vy: 0,
      scroll: 0,
      speed: 215,
      distance: 0,
      bonus: 0,
      gatesPassed: 0,
      phase: 0,
      gates: [],
      hearts: [],
      sparks: [],
      sparkTimer: 0,
      spawnTimer: 1.05,
      nextId: 1,
      active: false,
    };
    setScore(0);
    setGatesPassed(0);
    setIsNewRecord(false);
    setCountdown(3);
    if (isMobileViewport()) {
      setFullscreenOpen(true);
    }
    playGameSound('bonus', muted);
    setGameState('COUNTDOWN');
  }, [muted]);

  // 3-second countdown before tossing the bouquet
  useEffect(() => {
    if (gameState !== 'COUNTDOWN') return;
    const timer = window.setTimeout(() => {
      if (countdown > 1) {
        playGameSound('bonus', muted);
        setCountdown((prev) => prev - 1);
      } else {
        stateRef.current.active = true;
        stateRef.current.vy = FLAP_VY * 0.65;
        lastTimeRef.current = performance.now();
        playGameSound('jump', muted);
        setGameState('PLAYING');
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, gameState, muted]);

  useEffect(() => {
    const ctx = setupCanvas();
    if (ctx) renderScene(ctx);
  }, [gameState, countdown, bgLoaded, bouquetLoaded, fullscreenOpen, renderScene, setupCanvas]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let lastScoreUi = -1;
    let lastGatesUi = -1;

    const tick = (now: number) => {
      const ctx = setupCanvas();
      if (!ctx || !stateRef.current.active) return;

      const dt = Math.min(0.04, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      const st = stateRef.current;

      st.speed = Math.min(360, st.speed + dt * 4.5);
      st.scroll += st.speed * dt;
      st.distance += st.speed * dt * 0.05;
      st.phase += dt * 7;

      st.vy += GRAVITY * dt;
      st.by += st.vy * dt;

      // Ambient drifting petal sparks
      st.sparkTimer -= dt;
      if (st.sparkTimer <= 0) {
        st.sparks.push({
          x: BOUQUET_X - 24,
          y: st.by + (Math.random() - 0.5) * 18,
          vx: -st.speed * 0.55,
          vy: (Math.random() - 0.5) * 35,
          life: 0.55,
          maxLife: 0.55,
          size: 2.2 + Math.random() * 1.8,
          color: Math.random() > 0.45 ? '#FFF9EC' : '#F3D27A',
        });
        st.sparkTimer = 0.08;
      }
      st.sparks = st.sparks
        .map((sp) => ({
          ...sp,
          x: sp.x + sp.vx * dt,
          y: sp.y + sp.vy * dt,
          life: sp.life - dt,
        }))
        .filter((sp) => sp.life > 0);

      // Hit ceiling gently, hit ground ends toss
      if (st.by < 20) {
        st.by = 20;
        st.vy = Math.max(0, st.vy);
      }
      if (st.by >= GROUND_Y - 12) {
        renderScene(ctx);
        endGame(Math.floor(st.distance) + st.bonus);
        return;
      }

      // Spawn olive gates + floating hearts
      st.spawnTimer -= dt;
      if (st.spawnTimer <= 0) {
        const gapY = 115 + Math.random() * 130;
        const gate: OliveGate = {
          id: st.nextId++,
          x: LOGICAL_W + 30,
          gapY,
          gapH: Math.max(122, GATE_GAP - st.gatesPassed * 1.4),
          passed: false,
        };
        st.gates.push(gate);
        if (Math.random() > 0.3) {
          st.hearts.push({
            id: st.nextId++,
            x: LOGICAL_W + 30 + GATE_W / 2,
            y: gapY + (Math.random() - 0.5) * 44,
            collected: false,
          });
        }
        st.spawnTimer = 1.65;
      }

      st.gates = st.gates
        .map((g) => ({ ...g, x: g.x - st.speed * dt }))
        .filter((g) => g.x + GATE_W > -40);

      for (const g of st.gates) {
        if (!g.passed && g.x + GATE_W < BOUQUET_X) {
          g.passed = true;
          st.gatesPassed += 1;
          st.bonus += 35;
          playGameSound('bonus', muted);
        }
        const overlapsX = BOUQUET_X + 12 > g.x + 8 && BOUQUET_X - 12 < g.x + GATE_W - 8;
        if (overlapsX) {
          const topEdge = g.gapY - g.gapH / 2 + 4;
          const botEdge = g.gapY + g.gapH / 2 - 4;
          if (st.by - 10 < topEdge || st.by + 10 > botEdge) {
            renderScene(ctx);
            endGame(Math.floor(st.distance) + st.bonus);
            return;
          }
        }
      }

      st.hearts = st.hearts
        .map((h) => ({ ...h, x: h.x - st.speed * dt }))
        .filter((h) => !h.collected && h.x > -30);

      for (const h of st.hearts) {
        if (Math.abs(BOUQUET_X - h.x) < 22 && Math.abs(st.by - h.y) < 22) {
          h.collected = true;
          st.bonus += 50;
          playGameSound('coin', muted);
        }
      }

      const currentScore = Math.min(
        GAME_SCORE_LIMITS.maxBouquetScore,
        Math.floor(st.distance) + st.bonus
      );
      if (currentScore !== lastScoreUi) {
        lastScoreUi = currentScore;
        setScore(currentScore);
      }
      if (st.gatesPassed !== lastGatesUi) {
        lastGatesUi = st.gatesPassed;
        setGatesPassed(st.gatesPassed);
      }

      renderScene(ctx);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [endGame, gameState, muted, renderScene, setupCanvas]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        triggerFlap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, triggerFlap]);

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
        if (gameState === 'PLAYING') triggerFlap();
      }}
    />
  );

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
        Pronti al lancio…
      </p>
    </div>
  );

  const gameOverCard = (
    <div className="max-w-md w-full mx-auto bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 sm:p-6 text-center shadow-lg">
      <p className="font-classical text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#6B4A08]">
        {isNewRecord ? 'Nuovo record personale' : 'Bouquet atterrato!'}
      </p>
      <p className="mt-1.5 font-serif text-4xl sm:text-5xl font-semibold text-[#194B73] tabular-nums">
        {lastFinalScore} pt
      </p>
      <p className="mt-1 text-xs sm:text-sm text-[#4E4536] tabular-nums">
        Archi superati: {gatesPassed} · Miglior punteggio: {Math.max(bestScore, lastFinalScore)} pt
      </p>
      <button
        type="button"
        onClick={startGame}
        className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold hover:bg-[#213217] transition-colors cursor-pointer min-h-[44px]"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        <span>Lancia ancora</span>
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CDB88E]/70">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#194B73] leading-tight">
            Lancio del Bouquet
          </h2>
          <p className="text-xs sm:text-sm text-[#4E4536]">
            Tocca o premi Spazio per far volare il bouquet tra gli archi d’ulivo · Cuori +50 pt
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 tabular-nums shrink-0">
          <span className="text-xs font-semibold text-[#10324E]">Archi: {gatesPassed}</span>
          <span className="text-sm font-semibold text-[#2E4420]">{score} pt</span>
          <span className="text-xs text-[#6B4A08] inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{bestScore}</span>
          </span>
        </div>
      </div>

      <div className="flex justify-end sm:hidden">
        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#194B73] border border-[#CDB88E] bg-[#F8F2E4] hover:border-[#194B73] cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Schermo intero</span>
        </button>
      </div>

      {!fullscreenOpen && (
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#C48F1A] bg-[#DFEEF7] select-none touch-none">
          {canvasElement}

          {gameState === 'TITLE_MENU' && (
            <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/45 sm:flex sm:items-center sm:justify-center">
              <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
                <img
                  src={WEDDING_IMAGES.bouquetSprite}
                  alt="Bouquet ad acquerello di Alma con rose avorio, ulivo e limone"
                  width={130}
                  height={83}
                  className="w-28 h-auto mx-auto mb-2 drop-shadow-sm"
                />
                <p className="font-serif text-2xl sm:text-3xl text-[#194B73]">
                  Lancia il Bouquet di Alma
                </p>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                  Un gioco immediato con un solo tocco: passa tra gli ulivi di Tenuta Balzano senza far cadere il bouquet e raccogli i cuori!
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="mt-4 sm:mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer min-h-[44px]"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Inizia lancio</span>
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
      )}

      <MobileFullscreenStage
        open={fullscreenOpen}
        onClose={handleCloseFullscreen}
        title="Lancio del Bouquet"
        hud={
          <>
            <span className="font-semibold text-[#F3D27A]">{score} pt</span>
            <span className="text-[#F8F2E4]/80">Archi: {gatesPassed}</span>
          </>
        }
        controls={
          gameState === 'PLAYING' ? (
            <button
              type="button"
              onPointerDown={() => triggerFlap()}
              className="w-full py-3 rounded-xl bg-[#194B73] border border-[#F3D27A]/40 text-[#F8F2E4] font-semibold text-sm active:bg-[#10324E] touch-none min-h-[48px]"
            >
              Tocca per dare slancio al bouquet
            </button>
          ) : undefined
        }
      >
        {canvasElement}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#10324E]/55 flex items-center justify-center p-4">
            <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 text-center max-w-sm w-full shadow-xl">
              <img
                src={WEDDING_IMAGES.bouquetSprite}
                alt="Bouquet ad acquerello di Alma"
                width={110}
                height={70}
                className="w-24 h-auto mx-auto mb-1.5 drop-shadow-sm"
              />
              <p className="font-serif text-2xl text-[#194B73]">Lancia il Bouquet di Alma</p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold min-h-[44px]"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Inizia lancio</span>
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
