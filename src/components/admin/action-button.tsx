import type { ReactNode } from "react";
import type { ButtonVariant } from "./styles";
import { SubmitButton } from "./submit-button";

type ActionButtonProps = {
  /** A server action with its arguments already bound. */
  action: () => Promise<void>;
  children: ReactNode;
  label?: string;
  variant?: ButtonVariant;
  disabled?: boolean;
};

/** One-button form for quick row actions (toggle, reorder, archive). */
export function ActionButton({
  action,
  children,
  label,
  variant = "secondary",
  disabled,
}: ActionButtonProps) {
  return (
    <form action={action}>
      <SubmitButton variant={variant} label={label} disabled={disabled}>
        {children}
      </SubmitButton>
    </form>
  );
}

type MoveButtonsProps = {
  moveUp: () => Promise<void>;
  moveDown: () => Promise<void>;
  isFirst: boolean;
  isLast: boolean;
  itemName: string;
};

export function MoveButtons({ moveUp, moveDown, isFirst, isLast, itemName }: MoveButtonsProps) {
  return (
    <div className="flex gap-1">
      <ActionButton action={moveUp} variant="icon" label={`Move ${itemName} up`} disabled={isFirst}>
        ↑
      </ActionButton>
      <ActionButton action={moveDown} variant="icon" label={`Move ${itemName} down`} disabled={isLast}>
        ↓
      </ActionButton>
    </div>
  );
}
