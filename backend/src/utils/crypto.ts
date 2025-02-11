import { ethers } from 'ethers';

export const verifySignature = (nonce: string, signature: string, walletAddress: string): boolean => {
  try {
    const signerAddress = ethers.utils.verifyMessage(nonce, signature);
    return signerAddress.toLowerCase() === walletAddress.toLowerCase();
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
}; 