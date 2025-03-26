function SecondaryButton({
  name,
  onClick,
  className,
  buttonDisabled,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  buttonDisabled?: boolean;
}) {
  return (
    <div
      className={`bg-[#151515] rounded-[8px] p-[2.5px] border-[#fff] border-opacity-20 border-[3px] ${buttonDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onClick={buttonDisabled ? undefined : onClick}
      role={buttonDisabled ? undefined : "button"}
      tabIndex={buttonDisabled ? undefined : 0}
      onKeyDown={(e) => {
        if (!buttonDisabled && (e.key === 'Enter' || e.key === ' ')) {
          onClick && onClick();
        }
      }}
    >
      <div
        className={`rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515] ${className || ""}`}
      >
        <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px]">
          <div
            className={`w-fit px-[5px] py-[5px] md:px-[5px] sm:px-[10px] md:py-[5px] sm:py-[5px] whitespace-nowrap text-[14px] md:text-[18px] ${
              buttonDisabled ? "opacity-50" : ""
            }`}
          >
            {name}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SecondaryButton;
