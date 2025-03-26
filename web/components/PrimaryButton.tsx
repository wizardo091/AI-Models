function PrimaryButton({
  name,
  onClick,
  className,
  type,
  width,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  width?: string;
}) {
  return (
    <div
      className={`rounded-[8px] bg-custom-gradient cursor-pointer p-[2px] inline-block ${width || "w-auto"}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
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
