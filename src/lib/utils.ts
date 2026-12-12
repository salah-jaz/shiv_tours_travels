import type { MouseEvent } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const INTERACTIVE_ROW_TARGET_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "label",
  '[role="button"]',
  '[role="checkbox"]',
  '[role="menuitem"]',
  '[role="link"]',
  ".row-actions",
  ".package-list-actions",
  ".package-actions",
  ".customer-actions",
  ".row-crud-icons",
].join(", ");

/**
 * Toggles an expandable listing row when clicked, while ignoring clicks on
 * nested controls/action containers or active text selections.
 */
export function handleExpandableRowClick(
  event: MouseEvent<HTMLElement>,
  onToggle: () => void,
) {
  if (event.defaultPrevented) return;
  const target = event.target;
  const targetElement =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;
  if (targetElement) {
    const interactiveAncestor = targetElement.closest(INTERACTIVE_ROW_TARGET_SELECTOR);
    if (interactiveAncestor && interactiveAncestor !== event.currentTarget) {
      return;
    }
  }
  const selection = typeof window !== "undefined" ? window.getSelection?.() : null;
  if (
    selection &&
    !selection.isCollapsed &&
    selection.toString().trim().length > 0 &&
    selection.anchorNode &&
    event.currentTarget.contains(selection.anchorNode)
  ) {
    return;
  }
  onToggle();
}
