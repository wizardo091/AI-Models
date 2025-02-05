function PrimaryButton({
  name,
  onClick,
  className,
  type,
}: {
  name: string;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <div className="rounded-[8px] bg-custom-gradient p-[2px] inline-block w-auto">
      <div
        className={`rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515] w-auto ${className || ""}`}
      >
        <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px] w-auto">
          <button
            onClick={onClick}
            className="w-auto px-[5px] py-[8px]  sm:px-6 md:px-[10px]  text-white whitespace-nowrap text-[14px] md:text-[18px]"
          >
            {name}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PrimaryButton;
