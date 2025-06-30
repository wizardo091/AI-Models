function Footer() {
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

  return (
    <footer className="mt-10 pb-5 flex flex-col items-center justify-center">
      <img src="/alpaca-faded-icon.svg" alt="Alpaca Icon" />
      <div className="text-[#FFFFFF33]">
        © 2025 Alpaca Network. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;
