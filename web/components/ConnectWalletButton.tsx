import { ConnectButton } from "@rainbow-me/rainbowkit";
import { GradientButton } from "./ui/button";

export const ConnectWalletButton = () => {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        // Check if the component is ready and the user is connected
        const ready = mounted && authenticationStatus !== "loading";
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus || authenticationStatus === "authenticated");

        return (
          <div
            {...(!ready && {
              "aria-hidden": true,
              style: {
                opacity: 0,
                pointerEvents: "none",
                userSelect: "none",
              },
            })}
          >
            {(() => {
              if (!connected) {
                return (
                  <div className="w-full grid">
                    <GradientButton
                      variant="primary"
                      onClick={openConnectModal}
                      name="Connect Wallet"
                    />
                  </div>
                );
              }

              if (chain.unsupported) {
                return (
                  <div
                    className="rounded-[8px] bg-custom-gradient p-[2px] inline-block w-auto cursor-pointer"
                    onClick={openChainModal}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        openChainModal();
                      }
                    }}
                  >
                    <div className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] bg-[#151515] w-auto">
                      <div className="flex flex-col items-center justify-center bg-contain bg-no-repeat bg-center rounded-[8px] backdrop-blur-[3px] w-auto">
                        <div className="w-auto px-[5px] py-[8px] sm:px-6 md:px-8 text-white whitespace-nowrap text-[14px] md:text-[18px]">
                          Wrong Network
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <GradientButton
                  variant="secondary"
                  className="text-white"
                  onClick={openAccountModal}
                  name={account.displayName}
                />
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
};
