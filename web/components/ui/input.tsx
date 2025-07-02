import { cn } from "@/lib/utils";
import * as React from "react";

interface InputProps extends React.ComponentProps<"input"> {
  bordered?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, bordered = false, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          `w-full rounded-md font-normal px-3 py-2 text-lg shadow-sm bg-transparent placeholder:text-[#ffffff75]
           focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50`,
          bordered && "bg-[#1A1A1A] border border-white border-opacity-20",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
