function PrimaryButton({ name }: { name: string }) {
  return (
    <div className="bg-custom-gradient rounded-[8px] p-[2.5px] ">
      <div className="rounded-[8px] backdrop-blur-[42%] bg-cover pt-[2.5px]  p-[2px] bg-[#151515]">
        <button className=" w-auto px-[30px]  h-10">{name}</button>
      </div>
    </div>
  );
}

export default PrimaryButton;
