"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui";

/** The facilitator runs the sync; other views see the control and who holds it. */
export function FacilitatorButton({
  isFacilitator,
  onClick,
  children,
}: {
  isFacilitator: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button disabled={!isFacilitator} onClick={onClick}>
        {children}
      </Button>
      {!isFacilitator ? <span className="text-xs text-stone-500">The facilitator runs this step. Switch to their view.</span> : null}
    </span>
  );
}
