import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "default" | "outline" | "danger";
type Size = "md" | "sm";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "btn btn-primary",
  default: "btn",
  outline: "btn btn-outline",
  danger: "btn btn-danger",
};

/**
 * Thin wrapper around the .btn* classes in globals.css.
 *
 * Before this existed, every page hand-wrote its own className string
 * ("btn btn-primary btn-sm", "btn-outline", etc.), and a few of those
 * strings (btn-outline, btn-sm, btn-danger) referenced classes that were
 * never actually defined in globals.css — so those buttons silently
 * rendered unstyled. Routing every button through this component means
 * there's exactly one place that has to agree with the CSS.
 */
export function Button({
  variant = "default",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const classes = [VARIANT_CLASS[variant], size === "sm" ? "btn-sm" : "", className]
    .filter(Boolean)
    .join(" ");

  return <button className={classes} {...props} />;
}
