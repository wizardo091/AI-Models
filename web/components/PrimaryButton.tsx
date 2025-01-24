function PrimaryButton({
  name,
  onClick,
}: {
  name: string;
  onClick?: () => void;
}) {
  return (
    <div className="rounded-[8px] bg-custom-gradient p-[2px]">
      <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515]">
        <div className="flex flex-col items-center justify-center  bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px]">
          <button onClick={onClick} className="w-auto px-[30px] py-[10px]">
            {name}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PrimaryButton;
