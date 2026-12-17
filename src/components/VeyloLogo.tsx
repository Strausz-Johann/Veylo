"use client";

import React from "react";

interface VeyloLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}

export function VeyloLogo({ size = "md", showText = true }: VeyloLogoProps) {
  const iconDim = size === "lg" ? 56 : size === "sm" ? 36 : 44;

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="relative shrink-0"
        style={{ width: iconDim, height: iconDim }}
      >
        {/* Subtle violet aura */}
        <div
          className="absolute inset-0 rounded-[14px] blur-md opacity-60 pointer-events-none"
          style={{
            background: "linear-gradient(135deg, #B57BFF 0%, #6D28D9 100%)",
          }}
        />
        <svg
          width={iconDim}
          height={iconDim}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative drop-shadow-[0_6px_16px_rgba(155,92,255,0.45)]"
          aria-label="Logo Veylo"
        >
          <defs>
            <linearGradient
              id="veyloSquircleGrad"
              x1="6"
              y1="4"
              x2="58"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#B47CFF" />
              <stop offset="52%" stopColor="#8B4DFF" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
            <linearGradient
              id="veyloInnerHighlight"
              x1="32"
              y1="2"
              x2="32"
              y2="62"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Rounded Squircle */}
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill="url(#veyloSquircleGrad)"
          />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="15.25"
            stroke="url(#veyloInnerHighlight)"
            strokeWidth="1.5"
          />

          {/* Padlock Shackle */}
          <path
            d="M23 28V22.5C23 17.2533 27.0294 13 32 13C36.9706 13 41 17.2533 41 22.5V28"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Padlock Body */}
          <rect
            x="17.5"
            y="26.5"
            width="29"
            height="23.5"
            rx="7"
            fill="#FFFFFF"
          />

          {/* 4-Point Star inside Padlock (Kairo family) */}
          <path
            d="M32 30.8C32.5 34.4 33.8 35.7 37.4 36.2C33.8 36.7 32.5 38 32 41.6C31.5 38 30.2 36.7 26.6 36.2C30.2 35.7 31.5 34.4 32 30.8Z"
            fill="url(#veyloSquircleGrad)"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-bold tracking-tight text-white ${
              size === "lg"
                ? "text-2xl"
                : size === "sm"
                ? "text-base"
                : "text-[21px]"
            }`}
          >
            Veylo
          </span>
          <span
            className={`mt-1 uppercase font-medium text-slate-400 ${
              size === "lg"
                ? "text-[11px] tracking-[0.22em]"
                : "text-[9.5px] tracking-[0.19em]"
            }`}
          >
            COFRE INTELIGENTE
          </span>
        </div>
      )}
    </div>
  );
}

export function KairoIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label="Ícone Kairo Chamados"
    >
      <defs>
        <linearGradient
          id="kairoCoralGrad"
          x1="3"
          y1="3"
          x2="33"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FF7A59" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#kairoCoralGrad)" />
      <path
        d="M18 8.5C18.9 14.3 21.7 17.1 27.5 18C21.7 18.9 18.9 21.7 18 27.5C17.1 21.7 14.3 18.9 8.5 18C14.3 17.1 17.1 14.3 18 8.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
