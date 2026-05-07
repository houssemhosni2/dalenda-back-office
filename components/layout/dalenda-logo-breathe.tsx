"use client";

import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

interface DalendaLogoBreatheProps {
  className?: string;
  /** Total width in pixels. Height is auto. */
  size?: number;
  /** Full breathe cycle duration in seconds. */
  duration?: number;
  /** Optional aria label override. */
  label?: string;
}

/**
 * Dalenda animated logo · "breathe" variant for light backgrounds.
 * Bottom shape and top sparkle inversely scale: bottom expands while
 * top contracts, then the reverse — like a slow breath.
 *
 * Color comes from `currentColor`, so set text color via `className`
 * (e.g. `text-primary`) or a parent.
 */
export function DalendaLogoBreathe({
  className,
  size = 64,
  duration = 3.2,
  label = "Dalenda",
}: DalendaLogoBreatheProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex flex-col items-center justify-center text-primary",
        className
      )}
      style={{ width: size, ["--dl-duration" as string]: `${duration}s` } as CSSProperties}
    >
      <svg
        viewBox="0 0 10 10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: "40%", height: "auto", marginTop: "4%", marginRight: "2%", overflow: "visible" }}
        aria-hidden="true"
      >
        <g
          className="dl-breathe-top"
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        >
          <path
            d="M0 4.78442C2.6776 4.24855 4.25563 2.65843 4.78238 -0.0646591C5.30473 2.67156 6.89812 4.25292 9.55158 4.78442C6.90032 5.32466 5.29375 6.90384 4.78677 9.65755C4.28197 6.93227 2.68858 5.32685 0.00219439 4.78442H0Z"
            fill="currentColor"
          />
        </g>
      </svg>
      <svg
        viewBox="0 0 25 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: "100%", height: "auto", overflow: "visible", marginBottom: "5" }}
        aria-hidden="true"
      >
        <g
          className="dl-breathe-bottom"
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        >
          <path
            d="M13.3508 19.9372C19.4292 19.2938 24.0989 14.1733 24.1098 8.13449C24.1145 5.58748 24.1098 3.04048 24.1098 0.493473C24.1098 0.327941 24.091 0.162409 24.0801 0.00156158H22.5209C16.7152 1.22431 13.1973 4.71454 12.0768 10.7799C10.9674 4.77544 7.46986 1.22587 1.58734 0H0.07989C0.062653 0.0812043 0.039148 0.140546 0.039148 0.199888C0.042282 3.07952 -0.0736761 5.96383 0.078323 8.83566C0.437166 15.5959 6.5516 20.654 13.3493 19.9357L13.3508 19.9372Z"
            fill="currentColor"
          />
        </g>
      </svg>

      <style>{`
        @keyframes dl-breathe {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(0.55); opacity: 0.8; }
        }
        @keyframes dl-breathe-alt {
          0%, 100% { transform: scale(1) translateY(3px); opacity: 0.95; }
          50%      { transform: scale(1.85) translateY(2px); opacity: 1; }
        }
        .dl-breathe-bottom {
          transform-origin: 50% 50%;
          animation: dl-breathe var(--dl-duration, 3.2s) ease-in-out infinite;
          will-change: transform, opacity;
        }
        .dl-breathe-top {
          transform-origin: 50% 50%;
          animation: dl-breathe-alt var(--dl-duration, 3.2s) ease-in-out infinite;
          will-change: transform, opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .dl-breathe-bottom, .dl-breathe-top {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
