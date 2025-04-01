function PrimaryButton({
  name,
  onClick,
  className,
  type,
  width,
  disabled,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  width?: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={`rounded-[8px] bg-custom-gradient ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} p-[2px] inline-block ${width || "w-auto"}`}
      onClick={disabled ? undefined : onClick}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          onClick && onClick();
        }
      }}
    >
      <div
        className={`rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515] ${width || "w-auto"} ${className || ""}`}
      >
        <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px] w-auto">
          <div className="w-auto px-[5px] py-[8px] sm:px-6 md:px-[10px] text-white whitespace-nowrap text-[14px] md:text-[18px]">
            {name}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PrimaryButton;
