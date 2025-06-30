import { cn } from "@/lib/utils";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

const buttonVariants = cva(
  `inline-flex items-center justify-center whitespace-nowrap rounded-md transition-colors 
  focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring 
  disabled:pointer-events-none disabled:opacity-50 
  [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0`,
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        outline:
          "border border-white border-opacity-20 bg-[#151515] p-[2px] shadow-sm hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-4 py-2 text-xl text-white",
        sm: "h-8 px-3 text-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

const GradientButton = ({
  name,
  onClick,
  className,
  width,
  disabled,
  isActive = false,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  isActive?: boolean;
  width?: string;
  disabled?: boolean;
}) => {
  const variantClass = isActive
    ? "bg-custom-gradient"
    : "bg-[#151515] border-[3px] border-white border-opacity-20";

  return (
    <button
      type="button"
      className={`rounded-lg p-[1px] ${variantClass} ${width || "w-auto"} ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      <div
        className={`px-3 py-2 whitespace-nowrap text-xl rounded-lg bg-[#151515] ${className}`}
      >
        {name}
      </div>
    </button>
  );
};

export { Button, buttonVariants, GradientButton };
