function SecondaryButton({ name }: { name: string }) {
  return (
    <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] border-[#fff] border-opacity-20 border-[3px] bg-[#151515] ">
      <button className=" w-auto px-[30px]  h-10">{name}</button>
    </div>
  );
}

export default SecondaryButton;
