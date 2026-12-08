import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { bleedMargins } from "../shared/logic/bleed";

/**
 * Lets a block grow past Paseo's chat column on web when a Table or Diagram in it is wider.
 *
 * Paseo caps each chat item at its content width but clips only at the chat pane, so the
 * block takes negative margins up to the pane edges. The SDK has no option for this:
 * Relies on Paseo's DOM (first ancestor that clips horizontally is the pane);
 * switch to an SDK option if Paseo adds one.
 */
interface Bleed {
  /** Width (px) the block is currently widened by. */
  extra: number;
  need(id: string, px: number): void;
}

const BleedContext = createContext<Bleed | null>(null);

/** The DOM bits used here; the project builds without the DOM lib (see web.ts). */
interface Box {
  readonly parentElement: Box | null;
  readonly clientLeft: number;
  readonly clientWidth: number;
  getBoundingClientRect(): { left: number; right: number };
}
interface WebGlobal {
  getComputedStyle?(el: Box): { overflowX: string };
  ResizeObserver?: new (cb: () => void) => { observe(el: Box): void; disconnect(): void };
}

/** Space kept free at the pane edges. */
const EDGE = 16;

/**
 * Asks the surrounding block for enough width to show `content` px in a box measured at `box` px.
 * No-op outside a BleedArea (gallery, mobile).
 */
export function useBleed(content: number, box: number) {
  const bleed = useContext(BleedContext);
  const id = useId();
  // The box was measured under the extra width current when it changed, not the one in this render.
  const measured = useRef({ content: -1, box: -1, extra: 0 });
  if (measured.current.content !== content || measured.current.box !== box) {
    measured.current = { content, box, extra: bleed?.extra ?? 0 };
  }
  const px = content > 0 && box > 0 ? Math.max(0, Math.ceil(measured.current.extra + content - box)) : 0;
  useEffect(() => bleed?.need(id, px), [bleed?.need, id, px]);
  useEffect(() => () => bleed?.need(id, 0), [bleed?.need, id]);
}

export function BleedArea({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const probe = useRef<View | null>(null);
  const [needs, setNeeds] = useState<Record<string, number>>({});
  const [room, setRoom] = useState({ left: 0, right: 0 });
  const need = useCallback(
    (id: string, px: number) => setNeeds((prev) => ((prev[id] ?? 0) === px ? prev : { ...prev, [id]: px })),
    [],
  );
  const want = enabled ? Math.max(0, ...Object.values(needs)) : 0;
  const wide = want > 0;

  useEffect(() => {
    const web = globalThis as WebGlobal;
    const style = web.getComputedStyle;
    const node = probe.current as unknown as Box | null;
    if (!wide || !style || typeof node?.getBoundingClientRect !== "function") return;
    let found = node.parentElement;
    while (found && style(found).overflowX === "visible") found = found.parentElement;
    if (!found) return;
    const pane = found;
    const measure = () => {
      const own = node.getBoundingClientRect();
      const left = pane.getBoundingClientRect().left + pane.clientLeft;
      const right = left + pane.clientWidth;
      setRoom({
        left: Math.max(0, Math.round(own.left - left - EDGE)),
        right: Math.max(0, Math.round(right - own.right - EDGE)),
      });
    };
    measure();
    if (!web.ResizeObserver) return;
    const observer = new web.ResizeObserver(measure);
    observer.observe(pane);
    observer.observe(node);
    return () => observer.disconnect();
  }, [wide]);

  const margins = bleedMargins(want, room);
  const value = useMemo(() => ({ extra: margins.left + margins.right, need }), [margins.left, margins.right, need]);
  return (
    <BleedContext.Provider value={enabled ? value : null}>
      <View>
        <View ref={probe} style={{ height: 0 }} />
        <View style={{ marginLeft: -margins.left, marginRight: -margins.right }}>{children}</View>
      </View>
    </BleedContext.Provider>
  );
}
