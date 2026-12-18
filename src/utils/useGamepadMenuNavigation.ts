import { useEffect, useRef } from 'react';
import { PS4_BUTTONS } from './gamepadController.ts';
import {
  type NavDirection,
  type NavRect,
  type GridNavItem,
  findNext2DGridFocusIndex,
  findNextSpatialFocusIndex,
  resolveMenuGamepadDirection,
  globalStartButtonGate,
} from './gamepadNavigation.ts';

export {
  type NavDirection,
  type NavRect,
  type GridNavItem,
  findNext2DGridFocusIndex,
  findNextSpatialFocusIndex,
  resolveMenuGamepadDirection,
  globalStartButtonGate,
};

export interface UseGamepadMenuNavigationOptions {
  enabled: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onBack?: () => void;
  allowStartAsBack?: boolean;
  repeatDelayMs?: number;
  stickThreshold?: number;
  focusResetKey?: string | number | boolean;
}

const FOCUSABLE_SELECTOR = [
  'button:not(:disabled):not([aria-hidden="true"])',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  '[data-gp-nav]:not([aria-disabled="true"])',
].join(', ');

function getVisibleFocusableElements(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  const raw = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return raw.filter((el) => {
    if (el.getAttribute('data-gp-skip') === 'true' || el.closest('[data-gp-skip="true"]')) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

function setReactInputValue(input: HTMLInputElement, nextValue: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (setter) {
    setter.call(input, nextValue);
  } else {
    input.value = nextValue;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export function useGamepadMenuNavigation({
  enabled,
  containerRef,
  onBack,
  allowStartAsBack = true,
  repeatDelayMs = 180,
  stickThreshold = 0.48,
  focusResetKey,
}: UseGamepadMenuNavigationOptions): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const focusedElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (focusedElRef.current) {
        delete focusedElRef.current.dataset.gpFocused;
        focusedElRef.current = null;
      }
      return;
    }

    let rafId = 0;
    let isPrimed = false;
    let prevCross = false;
    let prevCircle = false;
    let prevOptions = false;
    let lastDir: NavDirection | null = null;
    let lastDirMoveAtMs = 0;

    const clearFocusMarker = () => {
      if (focusedElRef.current) {
        delete focusedElRef.current.dataset.gpFocused;
        focusedElRef.current = null;
      }
    };

    const applyFocus = (el: HTMLElement | null, scrollIntoView = true) => {
      if (focusedElRef.current && focusedElRef.current !== el) {
        delete focusedElRef.current.dataset.gpFocused;
      }
      focusedElRef.current = el;
      if (el) {
        el.dataset.gpFocused = 'true';
        if (scrollIntoView) {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    };

    const findActiveGamepad = (): Gamepad | null => {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
        return null;
      }
      const pads = navigator.getGamepads();
      if (!pads) return null;
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (gp && gp.connected) return gp;
      }
      return null;
    };

    const syncInitialFocusIfConnected = () => {
      const gp = findActiveGamepad();
      if (!gp) return;
      const items = getVisibleFocusableElements(containerRef.current);
      if (items.length === 0) return;
      const preferred =
        items.find((el) => el.getAttribute('data-gp-autofocus') === 'true') ?? items[0];
      applyFocus(preferred, false);
    };

    syncInitialFocusIfConnected();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !containerRef.current?.contains(target)) {
        clearFocusMarker();
        return;
      }
      const interactive = target.closest<HTMLElement>(FOCUSABLE_SELECTOR);
      if (interactive && focusedElRef.current && interactive !== focusedElRef.current) {
        clearFocusMarker();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);

    const tick = () => {
      const gp = findActiveGamepad();
      if (!gp) {
        isPrimed = false;
        prevCross = false;
        prevCircle = false;
        prevOptions = false;
        lastDir = null;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const crossPressed = Boolean(
        gp.buttons[PS4_BUTTONS.CROSS]?.pressed || (gp.buttons[PS4_BUTTONS.CROSS]?.value ?? 0) > 0.5
      );
      const circlePressed = Boolean(
        gp.buttons[PS4_BUTTONS.CIRCLE]?.pressed || (gp.buttons[PS4_BUTTONS.CIRCLE]?.value ?? 0) > 0.5
      );
      const optionsPressed = Boolean(
        gp.buttons[PS4_BUTTONS.OPTIONS]?.pressed ||
          (gp.buttons[PS4_BUTTONS.OPTIONS]?.value ?? 0) > 0.5
      );
      const dir = resolveMenuGamepadDirection(gp.buttons, gp.axes, stickThreshold);

      if (!isPrimed) {
        isPrimed = true;
        prevCross = crossPressed;
        prevCircle = circlePressed;
        prevOptions = optionsPressed;
        lastDir = dir;
        lastDirMoveAtMs = performance.now();
        if (!focusedElRef.current) {
          syncInitialFocusIfConnected();
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const items = getVisibleFocusableElements(containerRef.current);
      if (focusedElRef.current && !items.includes(focusedElRef.current)) {
        clearFocusMarker();
      }
      if (!focusedElRef.current && items.length > 0 && (dir || crossPressed)) {
        const preferred =
          items.find((el) => el.getAttribute('data-gp-autofocus') === 'true') ?? items[0];
        applyFocus(preferred, false);
      }

      const nowMs = performance.now();
      if (dir) {
        const shouldStep = dir !== lastDir || nowMs - lastDirMoveAtMs >= repeatDelayMs;
        if (shouldStep && items.length > 0) {
          lastDir = dir;
          lastDirMoveAtMs = nowMs;

          const curEl = focusedElRef.current;
          if (
            curEl instanceof HTMLInputElement &&
            curEl.type === 'range' &&
            (dir === 'left' || dir === 'right')
          ) {
            const min = curEl.min !== '' ? Number(curEl.min) : 0;
            const max = curEl.max !== '' ? Number(curEl.max) : 100;
            const rawStep = curEl.step !== '' ? Number(curEl.step) : 1;
            const jump = Math.max(rawStep, (max - min) / 20);
            const curVal = Number(curEl.value);
            const nextVal = Math.min(
              max,
              Math.max(min, curVal + (dir === 'right' ? jump : -jump))
            );
            setReactInputValue(curEl, String(Math.round(nextVal)));
          } else {
            const curIdx = curEl ? items.indexOf(curEl) : -1;
            const hasGridAttrs = items.some((el) => el.getAttribute('data-gp-row') !== null);

            if (hasGridAttrs) {
              const gridItems = items.map((el) => {
                const r = el.getBoundingClientRect();
                const rowAttr = el.getAttribute('data-gp-row');
                const colAttr = el.getAttribute('data-gp-col');
                return {
                  row: rowAttr !== null ? parseInt(rowAttr, 10) : 0,
                  col: colAttr !== null ? parseInt(colAttr, 10) : 0,
                  cx: r.left + r.width * 0.5,
                  cy: r.top + r.height * 0.5,
                };
              });
              const nextIdx = findNext2DGridFocusIndex(gridItems, curIdx, dir);
              if (nextIdx >= 0 && items[nextIdx]) {
                applyFocus(items[nextIdx], true);
              }
            } else {
              const rects: NavRect[] = items.map((el) => {
                const r = el.getBoundingClientRect();
                return {
                  left: r.left,
                  top: r.top,
                  right: r.right,
                  bottom: r.bottom,
                  cx: r.left + r.width * 0.5,
                  cy: r.top + r.height * 0.5,
                };
              });
              const nextIdx = findNextSpatialFocusIndex(rects, curIdx, dir);
              if (nextIdx >= 0 && items[nextIdx]) {
                applyFocus(items[nextIdx], true);
              }
            }
          }
        }
      } else {
        lastDir = null;
      }

      if (crossPressed && !prevCross) {
        const target = focusedElRef.current ?? items[0] ?? null;
        if (target) {
          applyFocus(target, true);
          if (target instanceof HTMLInputElement && target.type === 'range') {
            target.focus({ preventScroll: true });
          } else {
            target.click();
          }
        }
      } else if (
        (circlePressed && !prevCircle) ||
        (allowStartAsBack && optionsPressed && !prevOptions)
      ) {
        onBackRef.current?.();
      }

      prevCross = crossPressed;
      prevCircle = circlePressed;
      prevOptions = optionsPressed;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handlePointerDown, true);
      clearFocusMarker();
    };
  }, [enabled, containerRef, allowStartAsBack, repeatDelayMs, stickThreshold, focusResetKey]);
}
