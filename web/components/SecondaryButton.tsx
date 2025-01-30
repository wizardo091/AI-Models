function SecondaryButton({
  name,
  onClick,
}: {
  name: string;
  onClick?: () => void;
}) {
  return (
    <div className="bg-[#151515] rounded-[8px] p-[2.5px] border-[#fff] border-opacity-20 border-[3px]">
      <div className="rounded-[8px] backdrop-blur-[42%] bg-cover pt-[2.5px]  p-[2px] bg-[#151515]">
        <button onClick={onClick} className="w-auto px-[30px] h-10">
          {name}
        </button>
      </div>
    </div>
  );
}

export default SecondaryButton;
