// The visitor's pause choice for the endless animations of the home page (WCAG 2.2.2): the 3D character and the
// breathing of the background glow (onepager/ScrollGlow). One button – the one CharacterStage renders – sets it,
// everything that loops reads it. Kept for the browser session, under the key the character has always used.
import { useSyncExternalStore } from "react";
import { choreography } from "./choreography";

function readPaused(): boolean {
  try {
    return window.sessionStorage.getItem(choreography.pausedStorageKey) === "1";
  } catch {
    return false; // storage blocked: the choice just does not survive a reload
  }
}

function storePaused(paused: boolean) {
  try {
    if (paused) window.sessionStorage.setItem(choreography.pausedStorageKey, "1");
    else window.sessionStorage.removeItem(choreography.pausedStorageKey);
  } catch {
    /* see readPaused */
  }
}

let paused: boolean | null = null; // read from the storage on first use
let pausable = 0; // endless animations on the page besides the character
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function getAnimationsPaused(): boolean {
  if (paused === null) paused = readPaused();
  return paused;
}

export function setAnimationsPaused(next: boolean) {
  if (next === getAnimationsPaused()) return;
  paused = next;
  storePaused(next);
  notify();
}

/** Called on every change of the pause choice (and of what there is to pause). Returns the unsubscribe. */
export function subscribeAnimationPause(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAnimationsPaused(): boolean {
  return useSyncExternalStore(subscribeAnimationPause, getAnimationsPaused);
}

/**
 * An endless animation other than the character says that it can run on this page. The pause button then shows even
 * while the character is not there (still loading, or WebGL unavailable). Returns the undo.
 */
export function registerPausableAnimation(): () => void {
  pausable++;
  notify();
  let registered = true;
  return () => {
    if (!registered) return;
    registered = false;
    pausable--;
    notify();
  };
}

const hasPausableAnimation = () => pausable > 0;

/** Is there an endless animation besides the character that the pause button stops? */
export function useHasPausableAnimation(): boolean {
  return useSyncExternalStore(subscribeAnimationPause, hasPausableAnimation);
}
