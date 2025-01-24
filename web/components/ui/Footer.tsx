function Footer() {
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

  return (
    <footer className="lg:row-start-3 row-start-6 mt-10 lg:mt-0 pb-5 flex gap-6 flex-wrap items-center justify-center">
      <div className="flex flex-col items-center justify-center">
        <div className="flex flex-col">
          <img src="/alpaca-faded-icon.svg" alt="Alpaca Icon" />
        </div>
        <div className="flex font-Ubuntu text-[16px] text-center text-[#FFFFFF33]">
          © 2024 Alpaca Network. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
