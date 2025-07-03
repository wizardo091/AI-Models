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
                  <GradientButton
                    isActive={true}
                    onClick={openConnectModal}
                    name="Connect Wallet"
                    width="w-full"
                  />
                );
              }

              if (chain.unsupported) {
                return (
                  <GradientButton
                    className="text-white"
                    onClick={openChainModal}
                    name="Wrong Network"
                    width="w-full"
                  />
                );
              }

              return (
                <GradientButton
                  className="text-white"
                  onClick={openAccountModal}
                  name={account.displayName}
                  width="w-full"
                />
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
};
