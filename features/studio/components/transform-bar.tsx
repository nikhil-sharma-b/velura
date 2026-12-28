"use client"

import {
  FlipHorizontalIcon,
  FlipVerticalIcon,
  MagnetIcon,
} from "@phosphor-icons/react"
import type { ReactNode, Ref } from "react"

import { Button } from "@/components/ui/button"
import { KeyHint } from "@/components/ui/kbd"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  flippedPlacement,
  type ImagePlacement,
  MAX_PLACEMENT_SIZE,
  MIN_PLACEMENT_SIZE,
} from "@/engine"
import { usePlatform } from "@/features/commands/hooks/use-keybinds"
import { formatChord } from "@/features/commands/lib/chord"
import { cn } from "@/lib/utils"

import { degreesOf, resizedPlacement } from "../lib/placement-readout"
import { NumberField } from "./slider-setting"
import { BarButton, BarDivider, StudioBar, TipHint } from "./studio-bar"

/** The sizes the engine will draw a box at, which its fields hold to. */
const SIZE = {
  min: MIN_PLACEMENT_SIZE,
  max: MAX_PLACEMENT_SIZE,
  step: 1,
  decimals: 0,
}

/** The sign for an angle, which Inter has none of. */
function AngleSign() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 11 10"
      className="mr-0.375 ml-0.25 h-2.5 w-2.75 fill-none stroke-current stroke-[0.8]"
    >
      <path d="M9.5 .5L.75 9.25H11" />
    </svg>
  )
}

/** A number of the box beside its sign, there to be typed over. */
function Reading({ sign, children }: { sign: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.75">
      <span aria-hidden>{sign}</span>
      {children}
    </span>
  )
}

/**
 * The selection tools' bar while a box is up: how big it is and how far
 * turned, then what the box itself has no handle for, and the way out of it.
 * The numbers are out of Tab's way, as the arrow keys and the handles set the
 * same; a click types in them.
 */
export function TransformBar({
  placement,
  detail,
  turning,
  snapping,
  cancelRef,
  onChange,
  onSnapping,
  onCancel,
  onApply,
}: {
  placement: ImagePlacement
  /** What there is to say about the size, in a tooltip over it. */
  detail?: string
  /** The box is being turned, rather than moved or scaled. */
  turning: boolean
  snapping: boolean
  cancelRef: Ref<HTMLButtonElement>
  onChange(placement: ImagePlacement): void
  onSnapping(): void
  onCancel(): void
  onApply(): void
}) {
  const platform = usePlatform()
  const readout = (
    <div className="flex items-center gap-2.75 pl-1.75 text-label text-ink tabular-nums">
      <Reading sign="W">
        <NumberField
          fitted
          label="Width"
          {...SIZE}
          value={Math.round(placement.width)}
          inTabOrder={false}
          onCommit={(width) => onChange(resizedPlacement(placement, { width }))}
        />
      </Reading>
      <Reading sign="H">
        <NumberField
          fitted
          label="Height"
          {...SIZE}
          value={Math.round(placement.height)}
          inTabOrder={false}
          onCommit={(height) =>
            onChange(resizedPlacement(placement, { height }))
          }
        />
      </Reading>
      <Reading sign={<AngleSign />}>
        <NumberField
          fitted
          label="Angle"
          min={-360}
          max={360}
          step={1}
          decimals={0}
          unit="°"
          value={degreesOf(placement.rotation)}
          inTabOrder={false}
          onCommit={(degrees) =>
            onChange({ ...placement, rotation: (degrees * Math.PI) / 180 })
          }
        />
      </Reading>
    </div>
  )

  return (
    <StudioBar aria-label="Transform">
      {detail ? (
        <Tooltip>
          <TooltipTrigger asChild>{readout}</TooltipTrigger>
          <TooltipContent
            side="bottom"
            sideOffset={20}
            data-testid="transform-resolution"
          >
            {detail}
          </TooltipContent>
        </Tooltip>
      ) : (
        readout
      )}
      <span className="flex-1" />
      <KeyHint
        data-testid="bar-tip"
        keys={formatChord("shift", platform)}
        className="mr-2 max-[684px]:hidden"
      >
        {turning ? "Step by 15°" : "Free proportions"}
      </KeyHint>
      <BarDivider className="mr-2" />
      <BarButton
        label="Flip horizontally"
        onClick={() => onChange(flippedPlacement(placement, "horizontal"))}
      >
        <FlipHorizontalIcon />
      </BarButton>
      <BarButton
        label="Flip vertically"
        onClick={() => onChange(flippedPlacement(placement, "vertical"))}
      >
        <FlipVerticalIcon />
      </BarButton>
      <BarButton
        label={snapping ? "Snapping on" : "Snapping off"}
        aria-label="Snapping"
        aria-pressed={snapping}
        command="view.toggleSnapping"
        onClick={onSnapping}
      >
        <MagnetIcon />
      </BarButton>
      <BarDivider />
      <EndButton
        ref={cancelRef}
        label="Cancel"
        keys={formatChord("escape", platform)}
        variant="ghost"
        className="w-16.75"
        onClick={onCancel}
      />
      <EndButton
        label="Apply"
        keys={formatChord("enter", platform)}
        onClick={onApply}
      />
    </StudioBar>
  )
}

/** One of the two ways out, with the key that does the same in its tooltip. */
function EndButton({
  label,
  keys,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children"> & {
  label: string
  keys: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button {...props} className={cn("w-16.25 px-0 max-md:h-8", className)}>
          {label}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={17}>
        {label}
        <TipHint>{keys}</TipHint>
      </TooltipContent>
    </Tooltip>
  )
}
