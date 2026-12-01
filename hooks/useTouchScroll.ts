"use client";

import { useRef, type PointerEvent, type MouseEvent } from "react";

// Some kiosk touchscreens are exposed as a mouse by Chromium. Native touch
// keeps browser scrolling; mouse/pen drags emulate it without selecting text.
export default function useTouchScroll() {
    const drag = useRef<{
        id: number;
        y: number;
        top: number;
        moved: boolean;
    } | null>(null);
    const suppressClick = useRef(false);

    function onPointerDown(e: PointerEvent<HTMLElement>) {
        suppressClick.current = false;
        drag.current = null;
        if (!e.isPrimary || e.button !== 0 || e.pointerType === "touch") return;
        if (
            (e.target as HTMLElement).closest("[data-lb-scroll]") !==
                e.currentTarget ||
            (e.target as HTMLElement).closest(
                "input, textarea, select, [contenteditable], [data-no-drag]",
            )
        )
            return;
        if (e.currentTarget.scrollHeight <= e.currentTarget.clientHeight)
            return;
        drag.current = {
            id: e.pointerId,
            y: e.clientY,
            top: e.currentTarget.scrollTop,
            moved: false,
        };
    }
    function onPointerMove(e: PointerEvent<HTMLElement>) {
        const state = drag.current;
        if (!state || state.id !== e.pointerId || !(e.buttons & 1)) return;
        const delta = e.clientY - state.y;
        if (!state.moved && Math.abs(delta) < 7) return;
        if (!state.moved) {
            state.moved = true;
            suppressClick.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
        }
        e.currentTarget.scrollTop = state.top - delta;
        e.preventDefault();
    }
    function end(e: PointerEvent<HTMLElement>) {
        if (drag.current?.id !== e.pointerId) return;
        drag.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
    }
    function onClickCapture(e: MouseEvent<HTMLElement>) {
        if (!suppressClick.current) return;
        suppressClick.current = false;
        if (e.detail !== 0) {
            e.preventDefault();
            e.stopPropagation();
        }
    }
    return {
        onPointerDown,
        onPointerMove,
        onPointerUp: end,
        onPointerCancel: end,
        onLostPointerCapture: end,
        onClickCapture,
    };
}
