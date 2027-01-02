import { useEffect, useState } from 'react';
import { WEDDING_IMAGES } from '../../config/weddingConfig';
import type { RunnerCharacter } from '../../types/wedding';

export interface CaricatureImages {
  giovanni: HTMLImageElement | null;
  alma: HTMLImageElement | null;
}

/** Ritratto circolare (per avatar classifica) */
export function getCaricatureSrc(character: RunnerCharacter): string {
  return character === 'alma' ? WEDDING_IMAGES.almaCaricature : WEDDING_IMAGES.giovanniCaricature;
}

/** Caricatura a figura intera trasparente (per selettore personaggio e Canvas di gioco) */
export function getCaricatureBodySrc(character: RunnerCharacter): string {
  return character === 'alma' ? WEDDING_IMAGES.almaSprite : WEDDING_IMAGES.giovanniSprite;
}

/**
 * Precarica le caricature a figura intera trasparenti di Giovanni e Alma per il Canvas 2D.
 * Restituisce `null` finché l'immagine non è caricata (o in ambiente test jsdom).
 */
export function useCaricatureImages(): CaricatureImages {
  const [images, setImages] = useState<CaricatureImages>({ giovanni: null, alma: null });

  useEffect(() => {
    if (typeof Image === 'undefined') return;
    let cancelled = false;

    const load = (src: string, key: RunnerCharacter) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!cancelled) {
          setImages((prev) => ({ ...prev, [key]: img }));
        }
      };
      img.src = src;
    };

    load(WEDDING_IMAGES.giovanniSprite, 'giovanni');
    load(WEDDING_IMAGES.almaSprite, 'alma');

    return () => {
      cancelled = true;
    };
  }, []);

  return images;
}

/**
 * Disegna un medaglione caricatura circolare su Canvas 2D (usato come utility o fallback).
 */
export function drawCaricatureHead(
  ctx: CanvasRenderingContext2D,
  character: RunnerCharacter,
  cx: number,
  cy: number,
  radius: number,
  img: HTMLImageElement | null | undefined
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#F7F5F0';
  ctx.fill();

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
    ctx.clip();
    const scale = img.naturalWidth / Math.max(1, img.naturalHeight);
    const drawW = radius * 2.2 * Math.max(1, scale);
    const drawH = drawW / Math.max(0.2, scale);
    ctx.drawImage(img, cx - drawW / 2, cy - drawH * 0.34, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = character === 'alma' ? '#F4CEAD' : '#F2C9A5';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1F1B14';
  ctx.stroke();
  ctx.restore();
}

/**
 * Disegna la caricatura a figura intera originale di Giovanni o Alma con animazioni dinamiche
 * (rimbalzo di corsa, inclinazione in avanti, squash-and-stretch nel salto e accovacciamento).
 * L'origine `(x, feetY)` corrisponde al centro dei piedi.
 */
export function drawCaricatureCharacterBody(
  ctx: CanvasRenderingContext2D,
  character: RunnerCharacter,
  x: number,
  feetY: number,
  options: {
    ducking?: boolean;
    facing?: 1 | -1;
    stridePhase?: number;
    inAir?: boolean;
    headImg?: HTMLImageElement | null;
    bodyScale?: number;
    headRadius?: number;
  } = {}
): void {
  const {
    ducking = false,
    facing = 1,
    stridePhase = 0,
    inAir = false,
    headImg = null,
    bodyScale = 1,
  } = options;

  const baseHeight = (character === 'alma' ? 98 : 96) * bodyScale;

  // Dynamic expressive motion: bounce, lean, squash/stretch
  const runBounce = inAir ? 0 : Math.abs(Math.sin(stridePhase)) * 7;
  const tilt = ducking
    ? 0.24
    : inAir
      ? -0.09
      : Math.sin(stridePhase) * 0.06 + 0.035;
  const scaleX = ducking ? 1.12 : inAir ? 0.94 : 1 + Math.cos(stridePhase * 2) * 0.025;
  const scaleY = ducking ? 0.64 : inAir ? 1.07 : 1 - Math.cos(stridePhase * 2) * 0.025;

  ctx.save();
  ctx.translate(x, feetY - runBounce);
  ctx.scale(facing * scaleX, scaleY);
  ctx.rotate(tilt);

  if (headImg && headImg.complete && headImg.naturalWidth > 0 && headImg.naturalHeight > 0) {
    const aspect = headImg.naturalWidth / headImg.naturalHeight;
    const drawH = baseHeight;
    const drawW = drawH * aspect;
    // Slight backward X offset keeps Alma's flowing veil/dress balanced above her feet
    const xAnchor = character === 'alma' ? -drawW * 0.56 : -drawW * 0.48;
    ctx.drawImage(headImg, xAnchor, -drawH + 4, drawW, drawH);
  } else {
    // Lightweight fallback while loading / jsdom
    const w = baseHeight * 0.52;
    ctx.fillStyle = character === 'alma' ? '#FCF9F1' : '#194B73';
    ctx.strokeStyle = '#1F1B14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -baseHeight, w, baseHeight - 4, 12);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
