import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Heart, Maximize2, Play, RotateCcw, Trophy } from 'lucide-react';
import type { RunnerCharacter } from '../../types/wedding';
import { GAME_SCORE_LIMITS } from '../../config/gamesConfig';
import { playGameSound } from '../../utils/gameAudio';
import {
  drawCaricatureCharacterBody,
  getCaricatureBodySrc,
  useCaricatureImages,
} from './caricatureSprites';
import { isMobileViewport, MobileFullscreenStage } from './MobileFullscreenStage';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'stone' | 'pipe';
}

interface QuestionBlock {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  used: boolean;
  bumpOffset: number;
}

interface Coin {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  kind: 'coin' | 'lemon';
  phase: number;
}

interface ChiliEnemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
  alive: boolean;
  squishTimer: number;
}

interface PopParticle {
  x: number;
  y: number;
  vy: number;
  life: number;
  text: string;
  color: string;
}

interface CoinPlatformerGameProps {
  bestScore: number;
  initialCharacter: RunnerCharacter;
  onSelectCharacter: (char: RunnerCharacter) => void;
  onFinishGame: (score: number, character: RunnerCharacter) => void;
  muted: boolean;
}

const LOGICAL_W = 700;
const LOGICAL_H = 390;
const GROUND_Y = 328;
const WORLD_W = 2900;
const GRAVITY = 1950;
const JUMP_VY = -700;
const MOVE_SPEED = 245;
const ROUND_SECONDS = 60;
const PLAYER_HALF_W = 15;
const PLAYER_HEIGHT = 68;
const GOAL_X = 2740;

function createLevelData() {
  const platforms: Platform[] = [
    // Continuous ground segments with gentle scenic gaps
    { x: 0, y: GROUND_Y, w: 720, h: 62, kind: 'ground' },
    { x: 785, y: GROUND_Y, w: 690, h: 62, kind: 'ground' },
    { x: 1550, y: GROUND_Y, w: 640, h: 62, kind: 'ground' },
    { x: 2265, y: GROUND_Y, w: 650, h: 62, kind: 'ground' },

    // Mediterranean terracotta pipes
    { x: 460, y: GROUND_Y - 52, w: 54, h: 52, kind: 'pipe' },
    { x: 1090, y: GROUND_Y - 68, w: 56, h: 68, kind: 'pipe' },
    { x: 1840, y: GROUND_Y - 54, w: 54, h: 54, kind: 'pipe' },
    { x: 2450, y: GROUND_Y - 62, w: 54, h: 62, kind: 'pipe' },

    // Floating Magna Grecia stone ledges
    { x: 250, y: 235, w: 120, h: 20, kind: 'stone' },
    { x: 585, y: 225, w: 130, h: 20, kind: 'stone' },
    { x: 855, y: 235, w: 145, h: 20, kind: 'stone' },
    { x: 1225, y: 215, w: 155, h: 20, kind: 'stone' },
    { x: 1620, y: 235, w: 140, h: 20, kind: 'stone' },
    { x: 1965, y: 210, w: 160, h: 20, kind: 'stone' },
    { x: 2215, y: 245, w: 120, h: 20, kind: 'stone' },
    { x: 2555, y: 235, w: 115, h: 20, kind: 'stone' },
  ];

  const blocks: QuestionBlock[] = [
    { id: 1, x: 185, y: 215, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 2, x: 385, y: 155, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 3, x: 632, y: 135, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 4, x: 910, y: 145, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 5, x: 1285, y: 125, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 6, x: 1670, y: 145, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 7, x: 2028, y: 122, w: 34, h: 34, used: false, bumpOffset: 0 },
    { id: 8, x: 2365, y: 195, w: 34, h: 34, used: false, bumpOffset: 0 },
  ];

  let coinId = 1;
  const coins: Coin[] = [];
  const pushCoinRow = (startX: number, y: number, count: number, gap = 34, lemonEvery = 0) => {
    for (let i = 0; i < count; i++) {
      coins.push({
        id: coinId++,
        x: startX + i * gap,
        y,
        collected: false,
        kind: lemonEvery > 0 && i === lemonEvery ? 'lemon' : 'coin',
        phase: i * 0.55,
      });
    }
  };

  pushCoinRow(265, 200, 3);
  pushCoinRow(475, 240, 2, 26);
  pushCoinRow(600, 190, 3, 36, 1);
  pushCoinRow(722, 250, 2, 34);
  pushCoinRow(875, 200, 4, 34, 2);
  pushCoinRow(1105, 224, 2, 28);
  pushCoinRow(1245, 180, 4, 36, 1);
  pushCoinRow(1495, 246, 2, 34);
  pushCoinRow(1640, 200, 4, 34, 2);
  pushCoinRow(1985, 175, 4, 36, 1);
  pushCoinRow(2235, 210, 3, 34);
  pushCoinRow(2572, 200, 3, 34, 1);

  const enemies: ChiliEnemy[] = [
    { id: 1, x: 350, y: GROUND_Y, vx: 68, minX: 160, maxX: 430, alive: true, squishTimer: 0 },
    { id: 2, x: 960, y: GROUND_Y, vx: -78, minX: 810, maxX: 1060, alive: true, squishTimer: 0 },
    { id: 3, x: 1320, y: GROUND_Y, vx: 82, minX: 1170, maxX: 1450, alive: true, squishTimer: 0 },
    { id: 4, x: 1710, y: GROUND_Y, vx: -86, minX: 1580, maxX: 1810, alive: true, squishTimer: 0 },
    { id: 5, x: 2050, y: GROUND_Y, vx: 90, minX: 1920, maxX: 2160, alive: true, squishTimer: 0 },
    { id: 6, x: 2375, y: GROUND_Y, vx: -85, minX: 2290, maxX: 2430, alive: true, squishTimer: 0 },
  ];

  return { platforms, blocks, coins, enemies };
}

function drawCoinItem(ctx: CanvasRenderingContext2D, coin: Coin, camX: number) {
  const sx = coin.x - camX;
  if (sx < -30 || sx > LOGICAL_W + 30) return;

  const bob = Math.sin(coin.phase) * 4;
  const spin = Math.max(0.28, Math.abs(Math.cos(coin.phase * 0.9)));

  ctx.save();
  ctx.translate(sx, coin.y + bob);

  if (coin.kind === 'lemon') {
    ctx.fillStyle = '#F2C94C';
    ctx.strokeStyle = '#8F650D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 9.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2E4420';
    ctx.beginPath();
    ctx.ellipse(9, -7, 5, 2.8, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.scale(spin, 1);
    ctx.fillStyle = '#F5C542';
    ctx.strokeStyle = '#8F650D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFF3C4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawChiliEnemy(ctx: CanvasRenderingContext2D, enemy: ChiliEnemy, camX: number) {
  const sx = enemy.x - camX;
  if (sx < -40 || sx > LOGICAL_W + 40) return;

  ctx.save();
  ctx.translate(sx, enemy.y);
  if (!enemy.alive) {
    ctx.scale(1.25, 0.35);
  }
  const dir = enemy.vx >= 0 ? 1 : -1;
  ctx.scale(dir, 1);

  // Little feet
  ctx.fillStyle = '#2E2318';
  ctx.beginPath();
  ctx.ellipse(-6, -3, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -3, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Plump Calabrian chili pepper body
  ctx.fillStyle = '#C92A22';
  ctx.strokeStyle = '#5C110C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -16, 13, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Green stem cap
  ctx.fillStyle = '#2E4420';
  ctx.beginPath();
  ctx.ellipse(0, -29, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.5, -35, 3, 7);

  // Cheeky eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-4, -18, 3.2, 0, Math.PI * 2);
  ctx.arc(4, -18, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1F1B14';
  ctx.beginPath();
  ctx.arc(-3, -18, 1.5, 0, Math.PI * 2);
  ctx.arc(5, -18, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function CoinPlatformerGame({
  bestScore,
  initialCharacter,
  onSelectCharacter,
  onFinishGame,
  muted,
}: CoinPlatformerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const caricatureImages = useCaricatureImages();
  const caricatureRef = useRef(caricatureImages);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [character, setCharacter] = useState<RunnerCharacter>(initialCharacter);
  const [score, setScore] = useState(0);
  const [coinsCount, setCoinsCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [wonStage, setWonStage] = useState(false);
  const [lastFinalScore, setLastFinalScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const inputRef = useRef({ left: false, right: false, jumpQueued: false });

  const initialLevel = createLevelData();
  const stateRef = useRef({
    px: 72,
    py: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: 1 as 1 | -1,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    stride: 0,
    camX: 0,
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: ROUND_SECONDS,
    invulnTimer: 0,
    active: false,
    character: initialCharacter,
    platforms: initialLevel.platforms,
    blocks: initialLevel.blocks,
    coinItems: initialLevel.coins,
    enemies: initialLevel.enemies,
    popups: [] as PopParticle[],
  });

  useEffect(() => {
    caricatureRef.current = caricatureImages;
  }, [caricatureImages]);

  useEffect(() => {
    stateRef.current.character = character;
  }, [character]);

  const handleChooseCharacter = (char: RunnerCharacter) => {
    setCharacter(char);
    stateRef.current.character = char;
    onSelectCharacter(char);
  };

  const endGame = useCallback(
    (finalScore: number, didWin: boolean) => {
      const clamped = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, Math.max(0, Math.floor(finalScore)));
      stateRef.current.active = false;
      inputRef.current = { left: false, right: false, jumpQueued: false };
      setWonStage(didWin);
      setLastFinalScore(clamped);
      setIsNewRecord(clamped > bestScore && clamped > 0);
      setGameState('GAME_OVER');
      playGameSound(didWin ? 'win' : 'gameover', muted);
      if (clamped > 0) {
        onFinishGame(clamped, stateRef.current.character);
      }
    },
    [bestScore, muted, onFinishGame]
  );

  const handleCloseFullscreen = useCallback(() => {
    setFullscreenOpen(false);
    if (stateRef.current.active) {
      endGame(stateRef.current.score, false);
    }
  }, [endGame]);

  const renderScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const st = stateRef.current;
    const camX = st.camX;

    // Bright Mediterranean sky
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#9ECBE8');
    sky.addColorStop(0.62, '#DFEEF7');
    sky.addColorStop(1, '#F8F2E4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Sun & soft clouds
    ctx.fillStyle = '#F7DC88';
    ctx.beginPath();
    ctx.arc(610, 68, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 253, 248, 0.85)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 210 - camX * 0.2) % (LOGICAL_W + 240) + (LOGICAL_W + 240)) % (LOGICAL_W + 240) - 90;
      const cy = 54 + (i % 3) * 26;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2);
      ctx.arc(cx + 38, cy, 17, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills & Doric ruins
    ctx.fillStyle = '#B7C8A6';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= LOGICAL_W + 40; x += 40) {
      const h = 42 + Math.sin((x + camX * 0.35) * 0.008) * 18;
      ctx.lineTo(x, GROUND_Y - h);
    }
    ctx.lineTo(LOGICAL_W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Platforms
    for (const p of st.platforms) {
      const sx = p.x - camX;
      if (sx + p.w < -20 || sx > LOGICAL_W + 20) continue;

      if (p.kind === 'ground') {
        ctx.fillStyle = '#C9955B';
        ctx.fillRect(sx, p.y, p.w, p.h);
        ctx.fillStyle = '#4B6B2E';
        ctx.fillRect(sx, p.y, p.w, 12);
        ctx.fillStyle = '#6E9144';
        ctx.fillRect(sx, p.y, p.w, 4);
        ctx.fillStyle = 'rgba(110, 62, 24, 0.22)';
        for (let bx = 0; bx < p.w; bx += 36) {
          ctx.fillRect(sx + bx + 6, p.y + 24, 18, 10);
        }
      } else if (p.kind === 'stone') {
        ctx.fillStyle = '#E8DAC0';
        ctx.strokeStyle = '#9D7B4A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sx, p.y, p.w, p.h, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#194B73';
        ctx.fillRect(sx + 6, p.y + 6, p.w - 12, 4);
      } else {
        // Terracotta ceramic pipe
        ctx.fillStyle = '#C66A3C';
        ctx.strokeStyle = '#5C2C14';
        ctx.lineWidth = 2.2;
        ctx.fillRect(sx + 5, p.y + 14, p.w - 10, p.h - 14);
        ctx.strokeRect(sx + 5, p.y + 14, p.w - 10, p.h - 14);
        ctx.fillStyle = '#D97B4A';
        ctx.fillRect(sx, p.y, p.w, 16);
        ctx.strokeRect(sx, p.y, p.w, 16);
        ctx.fillStyle = '#194B73';
        ctx.fillRect(sx + 6, p.y + 24, p.w - 12, 6);
      }
    }

    // Question blocks (?)
    for (const b of st.blocks) {
      const sx = b.x - camX;
      if (sx + b.w < -20 || sx > LOGICAL_W + 20) continue;
      const sy = b.y - b.bumpOffset;

      ctx.fillStyle = b.used ? '#B8A786' : '#E8B838';
      ctx.strokeStyle = b.used ? '#6E624C' : '#7A5408';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(sx, sy, b.w, b.h, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = b.used ? '#6E624C' : '#FFFFFF';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.used ? '·' : '?', sx + b.w / 2, sy + b.h / 2 + 1);
    }

    // Finish Wedding Arch & Flag
    const gx = GOAL_X - camX;
    if (gx > -80 && gx < LOGICAL_W + 80) {
      ctx.fillStyle = '#FCF9F1';
      ctx.strokeStyle = '#C48F1A';
      ctx.lineWidth = 3;
      ctx.fillRect(gx - 28, GROUND_Y - 120, 10, 120);
      ctx.fillRect(gx + 18, GROUND_Y - 120, 10, 120);
      ctx.beginPath();
      ctx.arc(gx, GROUND_Y - 120, 28, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Floral banner
      ctx.fillStyle = '#2E4420';
      ctx.beginPath();
      ctx.arc(gx, GROUND_Y - 148, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9E2118';
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y - 108);
      ctx.lineTo(gx + 34, GROUND_Y - 96);
      ctx.lineTo(gx, GROUND_Y - 82);
      ctx.closePath();
      ctx.fill();
    }

    // Coins & Golden Lemons
    for (const c of st.coinItems) {
      if (!c.collected) drawCoinItem(ctx, c, camX);
    }

    // Enemies
    for (const e of st.enemies) {
      if (e.alive || e.squishTimer > 0) drawChiliEnemy(ctx, e, camX);
    }

    // Player (blink slightly while invulnerable)
    const blink = st.invulnTimer > 0 && Math.floor(st.invulnTimer * 14) % 2 === 0;
    if (!blink) {
      drawCaricatureCharacterBody(ctx, st.character, st.px - camX, st.py, {
        facing: st.facing,
        stridePhase: st.stride,
        inAir: !st.grounded,
        headImg: caricatureRef.current[st.character],
        bodyScale: 0.94,
      });
    }

    // Floating score popups
    for (const pop of st.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / 0.75));
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x - camX, pop.y);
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

  const triggerJump = useCallback(() => {
    if (!stateRef.current.active) return;
    inputRef.current.jumpQueued = true;
    stateRef.current.jumpBufferTimer = 0.14;
  }, []);

  const startGame = useCallback(() => {
    const level = createLevelData();
    stateRef.current = {
      px: 72,
      py: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      stride: 0,
      camX: 0,
      score: 0,
      coins: 0,
      lives: 3,
      timeLeft: ROUND_SECONDS,
      invulnTimer: 0,
      active: true,
      character,
      platforms: level.platforms,
      blocks: level.blocks,
      coinItems: level.coins,
      enemies: level.enemies,
      popups: [],
    };
    inputRef.current = { left: false, right: false, jumpQueued: false };
    setScore(0);
    setCoinsCount(0);
    setLives(3);
    setTimeLeft(ROUND_SECONDS);
    setWonStage(false);
    setIsNewRecord(false);
    lastTimeRef.current = performance.now();
    if (isMobileViewport()) {
      setFullscreenOpen(true);
    }
    setGameState('PLAYING');
  }, [character]);

  // Draw preview frame when idle or caricature loads
  useEffect(() => {
    const ctx = setupCanvas();
    if (ctx) renderScene(ctx);
  }, [character, gameState, caricatureImages, fullscreenOpen, renderScene, setupCanvas]);

  // Main game loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let lastUiScore = -1;
    let lastUiCoins = -1;
    let lastUiLives = -1;
    let lastUiSec = -1;

    const tick = (now: number) => {
      const ctx = setupCanvas();
      if (!ctx || !stateRef.current.active) return;

      const dt = Math.min(0.04, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;
      const st = stateRef.current;

      // Timer
      st.timeLeft = Math.max(0, st.timeLeft - dt);
      if (st.invulnTimer > 0) st.invulnTimer = Math.max(0, st.invulnTimer - dt);
      if (st.coyoteTimer > 0) st.coyoteTimer = Math.max(0, st.coyoteTimer - dt);
      if (st.jumpBufferTimer > 0) st.jumpBufferTimer = Math.max(0, st.jumpBufferTimer - dt);

      if (st.timeLeft <= 0) {
        endGame(st.score, false);
        return;
      }

      // Horizontal movement
      const dir = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
      st.vx = dir * MOVE_SPEED;
      if (dir !== 0) {
        st.facing = dir > 0 ? 1 : -1;
        st.stride += dt * 11;
      }

      // Jump with coyote time + buffering
      if (st.jumpBufferTimer > 0 && st.coyoteTimer > 0) {
        st.vy = JUMP_VY;
        st.grounded = false;
        st.coyoteTimer = 0;
        st.jumpBufferTimer = 0;
        inputRef.current.jumpQueued = false;
        playGameSound('jump', muted);
      }

      const prevX = st.px;
      const prevY = st.py;

      // Move X & resolve solid pipes/blocks horizontally
      st.px = Math.max(24, Math.min(WORLD_W - 24, st.px + st.vx * dt));
      for (const p of st.platforms) {
        if (p.kind !== 'pipe') continue;
        if (
          st.px + PLAYER_HALF_W > p.x &&
          st.px - PLAYER_HALF_W < p.x + p.w &&
          st.py > p.y + 4 &&
          st.py - PLAYER_HEIGHT < p.y + p.h
        ) {
          if (prevX + PLAYER_HALF_W <= p.x + 6) {
            st.px = p.x - PLAYER_HALF_W;
          } else if (prevX - PLAYER_HALF_W >= p.x + p.w - 6) {
            st.px = p.x + p.w + PLAYER_HALF_W;
          }
        }
      }

      // Move Y & resolve platforms
      st.vy += GRAVITY * dt;
      st.py += st.vy * dt;
      st.grounded = false;

      // Land on platforms
      if (st.vy >= 0) {
        for (const p of st.platforms) {
          const overlapsX = st.px + PLAYER_HALF_W > p.x + 2 && st.px - PLAYER_HALF_W < p.x + p.w - 2;
          if (overlapsX && prevY <= p.y + 8 && st.py >= p.y) {
            st.py = p.y;
            st.vy = 0;
            st.grounded = true;
            st.coyoteTimer = 0.11;
          }
        }
        for (const b of st.blocks) {
          const overlapsX = st.px + PLAYER_HALF_W > b.x + 2 && st.px - PLAYER_HALF_W < b.x + b.w - 2;
          if (overlapsX && prevY <= b.y + 8 && st.py >= b.y) {
            st.py = b.y;
            st.vy = 0;
            st.grounded = true;
            st.coyoteTimer = 0.11;
          }
        }
      } else {
        // Head-bump question blocks from underneath
        const headY = st.py - PLAYER_HEIGHT;
        const prevHeadY = prevY - PLAYER_HEIGHT;
        for (const b of st.blocks) {
          const overlapsX = st.px + PLAYER_HALF_W > b.x + 2 && st.px - PLAYER_HALF_W < b.x + b.w - 2;
          if (overlapsX && prevHeadY >= b.y + b.h - 10 && headY <= b.y + b.h) {
            st.py = b.y + b.h + PLAYER_HEIGHT;
            st.vy = 90;
            b.bumpOffset = 9;
            if (!b.used) {
              b.used = true;
              st.coins += 1;
              st.score = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, st.score + 50);
              st.popups.push({ x: b.x + b.w / 2, y: b.y - 6, vy: -55, life: 0.75, text: '+50', color: '#8F650D' });
              playGameSound('coin', muted);
            } else {
              playGameSound('bump', muted);
            }
          }
        }
      }

      // Fell into a scenic gap
      if (st.py > LOGICAL_H + 60) {
        st.lives -= 1;
        playGameSound('hit', muted);
        if (st.lives <= 0) {
          endGame(st.score, false);
          return;
        }
        st.px = Math.max(60, st.camX + 80);
        st.py = 140;
        st.vy = 0;
        st.invulnTimer = 1.4;
      }

      // Animate blocks & coins
      for (const b of st.blocks) {
        if (b.bumpOffset > 0) b.bumpOffset = Math.max(0, b.bumpOffset - dt * 52);
      }

      for (const c of st.coinItems) {
        if (c.collected) continue;
        c.phase += dt * 4.5;
        const dx = Math.abs(st.px - c.x);
        const dy = Math.abs(st.py - 34 - c.y);
        if (dx < 26 && dy < 38) {
          c.collected = true;
          const pts = c.kind === 'lemon' ? 40 : 25;
          st.coins += 1;
          st.score = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, st.score + pts);
          st.popups.push({
            x: c.x,
            y: c.y - 10,
            vy: -48,
            life: 0.65,
            text: `+${pts}`,
            color: c.kind === 'lemon' ? '#2E4420' : '#8F650D',
          });
          playGameSound(c.kind === 'lemon' ? 'bonus' : 'coin', muted);
        }
      }

      // Update patrolling chili peppers
      for (const e of st.enemies) {
        if (!e.alive) {
          e.squishTimer = Math.max(0, e.squishTimer - dt);
          continue;
        }
        e.x += e.vx * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }

        const dx = Math.abs(st.px - e.x);
        const feetAboveEnemy = prevY <= e.y - 18 && st.py >= e.y - 30 && st.vy > 0;
        if (dx < 24 && feetAboveEnemy) {
          e.alive = false;
          e.squishTimer = 0.45;
          st.vy = -440;
          st.score = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, st.score + 60);
          st.popups.push({ x: e.x, y: e.y - 34, vy: -52, life: 0.7, text: '+60', color: '#9E2118' });
          playGameSound('stomp', muted);
        } else if (dx < 21 && st.py > e.y - 26 && st.py - PLAYER_HEIGHT < e.y - 6 && st.invulnTimer <= 0) {
          st.lives -= 1;
          st.invulnTimer = 1.4;
          st.vy = -340;
          playGameSound('hit', muted);
          if (st.lives <= 0) {
            endGame(st.score, false);
            return;
          }
        }
      }

      // Update popups
      st.popups = st.popups
        .map((p) => ({ ...p, y: p.y + p.vy * dt, life: p.life - dt }))
        .filter((p) => p.life > 0);

      // Reached wedding arch goal!
      if (st.px >= GOAL_X - 10) {
        const timeBonus = Math.floor(st.timeLeft) * 5;
        st.score = Math.min(GAME_SCORE_LIMITS.maxCitrusScore, st.score + 200 + timeBonus);
        renderScene(ctx);
        endGame(st.score, true);
        return;
      }

      // Smooth side-scrolling camera
      const targetCam = Math.max(0, Math.min(WORLD_W - LOGICAL_W, st.px - LOGICAL_W * 0.34));
      st.camX += (targetCam - st.camX) * Math.min(1, dt * 8);

      // Sync React HUD only on changes
      const sec = Math.ceil(st.timeLeft);
      if (st.score !== lastUiScore) {
        lastUiScore = st.score;
        setScore(st.score);
      }
      if (st.coins !== lastUiCoins) {
        lastUiCoins = st.coins;
        setCoinsCount(st.coins);
      }
      if (st.lives !== lastUiLives) {
        lastUiLives = st.lives;
        setLives(st.lives);
      }
      if (sec !== lastUiSec) {
        lastUiSec = sec;
        setTimeLeft(sec);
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
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        inputRef.current.right = true;
      } else if (e.code === 'Space' || e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        triggerJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') inputRef.current.left = false;
      if (e.key === 'ArrowRight' || k === 'd') inputRef.current.right = false;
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
      {/* Top HUD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#CDB88E]/70">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#194B73] leading-tight">
            Salto delle Monete
          </h2>
          <p className="text-xs sm:text-sm text-[#4E4536]">
            Corri, salta i blocchi “?”, raccogli monete d’oro e raggiungi l’arco nuziale!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 tabular-nums shrink-0">
          <span className="inline-flex items-center gap-1" aria-label={`${lives} vite rimaste`}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${i < lives ? 'fill-[#9E2118] text-[#9E2118]' : 'text-[#CDB88E]'}`}
                aria-hidden="true"
              />
            ))}
          </span>
          <span className="text-xs font-semibold text-[#6B4A08]">Monete: {coinsCount}</span>
          <span className="text-sm font-semibold text-[#2E4420]">{score} pt</span>
          <span className="text-xs font-semibold text-[#10324E]">{timeLeft}s</span>
          <span className="text-xs text-[#6B4A08] inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{bestScore}</span>
          </span>
        </div>
      </div>

      {/* Character Selector + Fullscreen Trigger */}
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
                  disabled={gameState === 'PLAYING'}
                  onClick={() => handleChooseCharacter(char)}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-[#FCF9F1] text-[#194B73] shadow-sm'
                      : 'text-[#4E4536] hover:text-[#10324E]'
                  }`}
                >
                  <img
                    src={getCaricatureBodySrc(char)}
                    alt={`Caricatura di ${char === 'giovanni' ? 'Giovanni' : 'Alma'}`}
                    width={40}
                    height={52}
                    className="w-10 h-12 object-contain shrink-0 drop-shadow-xs"
                  />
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

      {/* Inline Canvas Container */}
      {!fullscreenOpen && (
        <>
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#C48F1A] bg-[#DFEEF7] select-none touch-none">
            <canvas
              ref={canvasRef}
              width={LOGICAL_W}
              height={LOGICAL_H}
              className="w-full h-auto block"
            />

            {gameState === 'TITLE_MENU' && (
              <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/55 sm:flex sm:items-center sm:justify-center">
                <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
                  <p className="font-serif text-2xl sm:text-3xl text-[#194B73]">
                    Salta con {character === 'giovanni' ? 'Giovanni' : 'Alma'}
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4E4536] leading-relaxed">
                    Usa Frecce / A-D + Spazio (o i pulsanti touch sotto). Colpisci i blocchi “?”, schiaccia i peperoncini dall’alto e arriva all’arco nuziale!
                  </p>
                  <button
                    type="button"
                    onClick={startGame}
                    className="mt-4 sm:mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Inizia avventura</span>
                  </button>
                </div>
              </div>
            )}

            {gameState === 'GAME_OVER' && (
              <div className="bg-[#FCF9F1] border-t border-[#C48F1A]/60 p-4 sm:p-5 sm:border-t-0 sm:absolute sm:inset-0 sm:bg-[#10324E]/68 sm:flex sm:items-center sm:justify-center">
                <div className="max-w-md w-full mx-auto sm:bg-[#FCF9F1] sm:border-2 sm:border-[#C48F1A] sm:rounded-2xl sm:p-6 text-center sm:shadow-lg">
                  <p className="font-classical text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#6B4A08]">
                    {wonStage
                      ? 'Arco nuziale raggiunto!'
                      : isNewRecord
                        ? 'Nuovo record personale'
                        : 'Partita terminata'}
                  </p>
                  <p className="mt-1.5 font-serif text-4xl sm:text-5xl font-semibold text-[#194B73] tabular-nums">
                    {lastFinalScore} pt
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-[#4E4536] tabular-nums">
                    Monete raccolte: {coinsCount} · Miglior punteggio: {Math.max(bestScore, lastFinalScore)} pt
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

          {/* Mobile Touch Controls */}
          {gameState === 'PLAYING' && (
            <div className="grid grid-cols-3 gap-2.5 sm:hidden">
              <button
                type="button"
                aria-label="Muovi a sinistra"
                onPointerDown={() => { inputRef.current.left = true; }}
                onPointerUp={() => { inputRef.current.left = false; }}
                onPointerLeave={() => { inputRef.current.left = false; }}
                onPointerCancel={() => { inputRef.current.left = false; }}
                className="inline-flex items-center justify-center gap-1.5 py-4 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[52px]"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span className="sr-only">Sinistra</span>
              </button>
              <button
                type="button"
                aria-label="Muovi a destra"
                onPointerDown={() => { inputRef.current.right = true; }}
                onPointerUp={() => { inputRef.current.right = false; }}
                onPointerLeave={() => { inputRef.current.right = false; }}
                onPointerCancel={() => { inputRef.current.right = false; }}
                className="inline-flex items-center justify-center gap-1.5 py-4 rounded-xl bg-[#EAF0F5] border border-[#194B73]/30 text-[#10324E] font-semibold text-sm active:bg-[#194B73] active:text-white touch-none min-h-[52px]"
              >
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
                <span className="sr-only">Destra</span>
              </button>
              <button
                type="button"
                aria-label="Salta"
                onPointerDown={() => triggerJump()}
                className="inline-flex items-center justify-center gap-1.5 py-4 rounded-xl bg-[#194B73] text-[#F8F2E4] font-semibold text-sm active:bg-[#10324E] touch-none min-h-[52px]"
              >
                <ArrowUp className="w-5 h-5" aria-hidden="true" />
                <span>Salta</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Mobile Fullscreen Horizontal Stage */}
      <MobileFullscreenStage
        open={fullscreenOpen}
        onClose={handleCloseFullscreen}
        title="Salto delle Monete"
        hud={
          <>
            <span className="font-semibold text-[#F3D27A]">{score} pt</span>
            <span className="text-[#F8F2E4]/85">{timeLeft}s</span>
          </>
        }
        controls={
          gameState === 'PLAYING' ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Muovi a sinistra"
                  onPointerDown={() => { inputRef.current.left = true; }}
                  onPointerUp={() => { inputRef.current.left = false; }}
                  onPointerLeave={() => { inputRef.current.left = false; }}
                  onPointerCancel={() => { inputRef.current.left = false; }}
                  className="w-14 h-12 rounded-xl bg-[#EAF0F5] text-[#10324E] inline-flex items-center justify-center active:bg-[#C48F1A] touch-none"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Muovi a destra"
                  onPointerDown={() => { inputRef.current.right = true; }}
                  onPointerUp={() => { inputRef.current.right = false; }}
                  onPointerLeave={() => { inputRef.current.right = false; }}
                  onPointerCancel={() => { inputRef.current.right = false; }}
                  className="w-14 h-12 rounded-xl bg-[#EAF0F5] text-[#10324E] inline-flex items-center justify-center active:bg-[#C48F1A] touch-none"
                >
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                aria-label="Salta"
                onPointerDown={() => triggerJump()}
                className="px-7 h-12 rounded-xl bg-[#194B73] border border-[#F3D27A]/40 text-[#F8F2E4] font-semibold text-sm inline-flex items-center gap-1.5 active:bg-[#10324E] touch-none"
              >
                <ArrowUp className="w-5 h-5" aria-hidden="true" />
                <span>Salta</span>
              </button>
            </div>
          ) : undefined
        }
      >
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          className="max-w-full max-h-full w-auto h-full aspect-[700/390] block rounded-lg border border-[#C48F1A]/60"
        />
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#10324E]/55 flex items-center justify-center p-4">
            <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 text-center max-w-sm w-full shadow-xl">
              <p className="font-serif text-2xl text-[#194B73]">
                Salta con {character === 'giovanni' ? 'Giovanni' : 'Alma'}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold min-h-[44px]"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Inizia avventura</span>
              </button>
            </div>
          </div>
        )}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#10324E]/65 flex items-center justify-center p-4">
            <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-2xl p-5 text-center max-w-sm w-full shadow-xl">
              <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#6B4A08]">
                {wonStage ? 'Arco nuziale raggiunto!' : isNewRecord ? 'Nuovo record!' : 'Partita terminata'}
              </p>
              <p className="mt-1 font-serif text-4xl font-semibold text-[#194B73] tabular-nums">
                {lastFinalScore} pt
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Gioca ancora</span>
              </button>
            </div>
          </div>
        )}
      </MobileFullscreenStage>
    </div>
  );
}
