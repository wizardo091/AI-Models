import { body, param, ValidationChain } from 'express-validator';
import { ethers } from 'ethers';

export const validateWalletAddress = (field: string = 'walletAddress'): ValidationChain => {
  return body(field)
    .trim()
    .notEmpty()
    .withMessage('Wallet address required')
    .isString()
    .withMessage('Wallet address must be a string')
    .custom((value: string) => {
      try {
        // Check if it's a valid Ethereum address
        if (!ethers.utils.isAddress(value)) {
          throw new Error('Invalid Ethereum address format');
        }
        // Convert to checksum address
        const checksumAddress = ethers.utils.getAddress(value);
        return true;
      } catch (error) {
        throw new Error('Invalid Ethereum address');
      }
    });
};

export const validateWalletAddressParam = (paramName: string = 'walletAddress'): ValidationChain => {
  return param(paramName)
    .trim()
    .notEmpty()
    .withMessage('Wallet address required')
    .isString()
    .withMessage('Wallet address must be a string')
    .custom((value: string) => {
      try {
        if (!ethers.utils.isAddress(value)) {
          throw new Error('Invalid Ethereum address format');
        }
        const checksumAddress = ethers.utils.getAddress(value);
        return true;
      } catch (error) {
        throw new Error('Invalid Ethereum address');
      }
    });
}; 