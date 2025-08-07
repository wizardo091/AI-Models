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
        default: "",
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
const GradientDiv = React.forwardRef<
  HTMLDivElement,
  {
    children: React.ReactNode;
    className?: string;
    outerClass?: string;
    innerClass?: string;
    borderRadius?: string;
    borderWidth?: string;
    isActive?: boolean;
    customGradient?: string;
    onClick?: () => void;
    style?: React.CSSProperties;
  } & React.HTMLAttributes<HTMLDivElement>
>(
  (
    {
      children,
      className,
      outerClass,
      innerClass,
      borderRadius = "8px",
      borderWidth = "2.5px",
      isActive = false,
      customGradient,
      onClick,
      style,
      ...props
    },
    ref
  ) => {
    const baseClass = `relative inline-block rounded-[8px] overflow-hidden h-fit p-[2.5px] box-border  ${outerClass || ""}`;

    return (
      <div
        ref={ref}
        onClick={onClick}
        style={{
          background:
            "linear-gradient(135deg, #F69C29 0%, #F55376 32%, #7B61FF 64%, #6FCFB2 100%)",
          ...style,
        }}
        className={baseClass}
        {...props}
      >
        <div
          className={`bg-[#151515] text-lg md:text-xl px-3 py-2 rounded-[6px] whitespace-nowrap w-full flex items-center justify-center ${className}`}
        >
          {children}
        </div>
      </div>
    );
  }
);

GradientDiv.displayName = "GradientDiv";

const GradientButton = ({
  name,
  onClick,
  className,
  outerClass,
  width,
  disabled,
  isActive = false,
  children,
  nonButton = false, // new prop to opt out of <button>
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  outerClass?: string;
  isActive?: boolean;
  width?: string;
  disabled?: boolean;
  children?: React.ReactNode;
  nonButton?: boolean;
}) => {
  const baseClass = `relative inline-block rounded-[8px] overflow-hidden h-fit p-[2.5px] box-border ${width || "w-auto"} ${
    disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
  } ${outerClass || ""}`;

  const content = (
    <div
      className={`bg-[#151515] text-lg md:text-xl px-3 py-2 rounded-[6px] whitespace-nowrap w-full flex items-center justify-center ${className}`}
    >
      {children || name}
    </div>
  );

  if (nonButton) {
    return (
      <div
        onClick={disabled ? undefined : onClick}
        style={{
          background: isActive
            ? "linear-gradient(135deg, #F69C29 0%, #F55376 32%, #7B61FF 64%, #6FCFB2 100%)"
            : "#484848",
        }}
        className={baseClass}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      style={{
        background: isActive
          ? "linear-gradient(135deg, #F69C29 0%, #F55376 32%, #7B61FF 64%, #6FCFB2 100%)"
          : "#484848",
      }}
      className={baseClass}
    >
      {content}
    </button>
  );
};

export { Button, buttonVariants, GradientButton, GradientDiv };
