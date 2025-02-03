function SecondaryButton({
  name,
  onClick,
  className,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <div className="bg-[#151515] rounded-[8px] p-[2.5px] border-[#fff] border-opacity-20 border-[3px]">
      <div
        className={`rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515] ${className || ""}`}
      >
        <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px]">
          <button
            onClick={onClick}
            className="w-fit px-[30px] md:px-[5px] sm:px-[10px] py-[10px] md:py-[5px] sm:py-[5px] whitespace-nowrap text-[14px] md:text-[18px]"
          >
            {name}
          </button>
        </div>
      </div>
    </div>
  );
}

export default SecondaryButton;
