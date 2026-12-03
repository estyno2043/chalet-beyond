/*
 * RollButton — pill CTA with a rising fill and a rolling label.
 *
 * Markup and hover logic adapted from Animata's Swipe Button (label copy that
 * rolls in from below) and Magic UI's Interactive Hover Button (a fill that
 * grows from inside the pill); styles rewritten to the Dark Timber tokens.
 *
 * Hover never jumps the button: the fill rises as a dome from the bottom and
 * the label rolls up, so the change reads as the button filling. The pill only
 * leans towards the pointer (magnetic). The second label row is the filled
 * state's copy, so its colour is correct the moment it appears.
 */
import {
  useEffect,
  useRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import "./roll-button.css";

type Tone = "outline" | "solid" | "ghost";
type Size = "lg" | "sm";
/** subtle: leans while the pointer is on it. strong: the page's main CTA. */
type Magnetic = "subtle" | "strong";

type Common = {
  children: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  size?: Size;
  magnetic?: Magnetic;
  className?: string;
};

/** Strong pull starts this far outside the pill. */
const MAGNET_REACH = 40;
/** Travel at the edge of the reach; the label drifts past the pill for depth. */
const MAGNET_PILL = { x: 12, y: 8 };
const MAGNET_LABEL = { x: 4, y: 3 };
/** Slightly under-damped: follows with a little weight, settles in ~0.35 s. */
const MAGNET_SPRING = { stiffness: 180, damping: 14, mass: 0.6 };

/**
 * A damped spring towards a 2D target, stepped once per frame and idle at
 * rest. Inline rather than Motion's useSpring, which would add ~4 KB to the
 * first bundle for an effect touch screens never run.
 */
function createSpring(render: (x: number, y: number) => void) {
  const { stiffness, damping, mass } = MAGNET_SPRING;
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let tx = 0;
  let ty = 0;
  let frame = 0;
  let last = 0;
  const step = (now: number) => {
    // Capped so a dropped frame cannot fling the pill.
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    vx += ((stiffness * (tx - x) - damping * vx) / mass) * dt;
    vy += ((stiffness * (ty - y) - damping * vy) / mass) * dt;
    x += vx * dt;
    y += vy * dt;
    const settled =
      Math.abs(tx - x) + Math.abs(ty - y) < 0.002 &&
      Math.abs(vx) + Math.abs(vy) < 0.02;
    if (settled) {
      x = tx;
      y = ty;
      vx = vy = 0;
      frame = 0;
    } else {
      frame = requestAnimationFrame(step);
    }
    render(x, y);
  };
  return {
    x: () => x,
    y: () => y,
    set(nextX: number, nextY: number) {
      tx = nextX;
      ty = nextY;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

// Both kinds write `translate`, not `transform`, so the :active press scale
// still applies while the pill is pulled.
function useMagnetic<T extends HTMLElement>(kind: Magnetic) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === "undefined") return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;

    if (kind === "subtle") {
      const onMouseMove = (e: MouseEvent) => {
        const rect = node.getBoundingClientRect();
        const x = e.clientX - (rect.left + rect.width / 2);
        const y = e.clientY - (rect.top + rect.height / 2);
        node.style.translate = `${x * 0.14}px ${y * 0.18}px`;
      };
      const onMouseLeave = () => {
        node.style.translate = "";
      };
      node.addEventListener("mousemove", onMouseMove);
      node.addEventListener("mouseleave", onMouseLeave);
      return () => {
        node.removeEventListener("mousemove", onMouseMove);
        node.removeEventListener("mouseleave", onMouseLeave);
      };
    }

    // Strong: the pill reaches for the pointer from MAGNET_REACH away and
    // springs back when it leaves.
    const label = node.querySelector<HTMLElement>(".roll-btn__label");
    // Normalised pull, -1…1 on each axis.
    const pull = createSpring((x, y) => {
      const px = (n: number) => `${n.toFixed(2)}px`;
      node.style.translate = `${px(x * MAGNET_PILL.x)} ${px(y * MAGNET_PILL.y)}`;
      if (label)
        label.style.translate = `${px(x * MAGNET_LABEL.x)} ${px(y * MAGNET_LABEL.y)}`;
    });
    let engaged = false;
    const release = () => {
      if (!engaged) return;
      engaged = false;
      pull.set(0, 0);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = node.getBoundingClientRect();
      // Measure from the resting centre, not the pulled one.
      const centreX = rect.left + rect.width / 2 - pull.x() * MAGNET_PILL.x;
      const centreY = rect.top + rect.height / 2 - pull.y() * MAGNET_PILL.y;
      const x = (e.clientX - centreX) / (rect.width / 2 + MAGNET_REACH);
      const y = (e.clientY - centreY) / (rect.height / 2 + MAGNET_REACH);
      if (Math.abs(x) > 1 || Math.abs(y) > 1) return release();
      engaged = true;
      pull.set(x, y);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", release, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", release);
      document.documentElement.removeEventListener("pointerleave", release);
      pull.stop();
      node.style.translate = "";
      if (label) label.style.translate = "";
    };
  }, [kind]);
  return ref;
}

function Face({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="roll-btn__label">
      <span className="roll-btn__row">
        {icon}
        <span>{children}</span>
      </span>
      <span className="roll-btn__row roll-btn__row--next" aria-hidden="true">
        {icon}
        <span>{children}</span>
      </span>
    </span>
  );
}

export function RollLink({
  children,
  icon,
  tone = "outline",
  size = "lg",
  magnetic = "subtle",
  className,
  ...props
}: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useMagnetic<HTMLAnchorElement>(magnetic);
  return (
    <a
      ref={ref}
      {...props}
      className={cn("roll-btn", className)}
      data-tone={tone}
      data-size={size}
      data-magnetic={magnetic}
    >
      <span className="roll-btn__fill" aria-hidden="true" />
      <Face icon={icon}>{children}</Face>
    </a>
  );
}

export function RollButton({
  children,
  icon,
  tone = "outline",
  size = "lg",
  magnetic = "subtle",
  className,
  type = "button",
  ...props
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useMagnetic<HTMLButtonElement>(magnetic);
  return (
    <button
      ref={ref}
      {...props}
      type={type}
      className={cn("roll-btn", className)}
      data-tone={tone}
      data-size={size}
      data-magnetic={magnetic}
    >
      <span className="roll-btn__fill" aria-hidden="true" />
      <Face icon={icon}>{children}</Face>
    </button>
  );
}
