import { useId } from "react"

import {
  PencilIcon,
  PencilSimpleIcon,
  PenNibIcon,
  PaintBrushIcon,
  SprayBottleIcon,
  MarkerCircleIcon,
  EraserIcon,
  SquareIcon,
  WaveformIcon,
} from "@phosphor-icons/react"

/** Material silhouettes stay consistent in the tool rail, picker and active control. */
export function BrushIcon({
  id,
  className,
}: {
  id: string
  className?: string
}) {
  const Icon =
    {
      "builtin:pencil": PencilIcon,
      "builtin:charcoal": PencilSimpleIcon,
      "builtin:ink": PenNibIcon,
      "builtin:round": PaintBrushIcon,
      "builtin:airbrush": SprayBottleIcon,
      "builtin:marker": MarkerCircleIcon,
    }[id] ?? PaintBrushIcon
  return (
    <Icon
      className={className}
      weight={id === "builtin:charcoal" ? "fill" : undefined}
    />
  )
}

/** The solid eraser is a fixed block; the waveform badge signals pressure. */
export function EraserToolIcon({
  kind,
  className,
}: {
  kind: "solid" | "pressure"
  className?: string
}) {
  if (kind === "solid")
    return <EraserIcon className={className} weight="fill" />

  return (
    <span className="relative inline-flex size-5 items-center justify-center">
      <EraserIcon className={className} />
      <WaveformIcon
        aria-hidden="true"
        className="absolute -right-1 -bottom-1 size-2.5 rounded-full bg-primary p-px text-primary-foreground"
        weight="bold"
      />
    </span>
  )
}

/**
 * A fingertip dragging paint behind it, the one icon Phosphor does not have:
 * drawn on the design's Icons page, at the stroke of Phosphor Light.
 */
export function SmudgeToolIcon({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id={`${id}-trail`}
          gradientUnits="userSpaceOnUse"
          x1="2.966"
          x2="15.57"
          y1="0"
          y2="0"
        >
          <stop stopColor="currentColor" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.08" />
        </linearGradient>
        {/* Keeps the trail clear of the finger in front of it. */}
        <mask id={`${id}-finger`} maskUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="white" />
          <path
            transform="translate(4.5 9)"
            d="M0 13.5V3.75C0 1.679 1.679 0 3.75 0S7.5 1.679 7.5 3.75V13.5Z"
            fill="black"
            stroke="black"
            strokeWidth="1.125"
          />
        </mask>
      </defs>
      <g mask={`url(#${id}-finger)`}>
        <path
          transform="translate(7.485 7.04)"
          d="M0 1.679C2.438 -0.384 6.577 -0.477 10.89 1.023C12.577 1.585 12.015 2.898 13.515 3.273C15.39 3.835 15.39 6.273 13.515 6.835C12.015 7.21 12.577 8.523 10.515 8.898C7.89 9.46 6.202 9.648 4.89 9.648V11.71H1.515V2.335L0 1.679Z"
          fill={`url(#${id}-trail)`}
        />
      </g>
      <g
        stroke="currentColor"
        strokeWidth="1.125"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          transform="translate(4.5 9)"
          d="M0 13.125V3.75C0 1.679 1.679 0 3.75 0S7.5 1.679 7.5 3.75V13.125"
        />
        <path
          transform="translate(6.375 11.813)"
          d="M0 3.938V1.875C0 0.839 0.839 0 1.875 0S3.75 0.839 3.75 1.875V3.938Z"
        />
      </g>
    </svg>
  )
}

/** The eraser that takes whole shapes, badged with one. */
export function ShapeEraserIcon({ className }: { className?: string }) {
  return (
    <span className="relative inline-flex size-5 items-center justify-center">
      <EraserIcon className={className} />
      <SquareIcon
        aria-hidden="true"
        className="absolute -right-1 -bottom-1 size-2.5 rounded-full bg-primary p-px text-primary-foreground"
        weight="fill"
      />
    </span>
  )
}

/** The vector brush, badged like the eraser when its width follows pressure. */
export function VectorBrushToolIcon({
  kind,
  className,
}: {
  kind: "solid" | "pressure"
  className?: string
}) {
  if (kind === "solid")
    return <PaintBrushIcon className={className} weight="fill" />

  return (
    <span className="relative inline-flex size-5 items-center justify-center">
      <PaintBrushIcon className={className} />
      <WaveformIcon
        aria-hidden="true"
        className="absolute -right-1 -bottom-1 size-2.5 rounded-full bg-primary p-px text-primary-foreground"
        weight="bold"
      />
    </span>
  )
}
