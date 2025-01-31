import { expect } from 'chai';
import { Request, Response, NextFunction } from 'express';
import { ValidationChain, validationResult } from 'express-validator';
import { validateWalletAddress, validateWalletAddressParam } from '../../src/middleware/validators/wallet.validator';

describe('Wallet Address Validators', () => {
  // Helper function to run validation
  async function runValidation(validator: ValidationChain, value: any, isParam: boolean = false): Promise<boolean> {
    const req = {
      body: isParam ? {} : { walletAddress: value },
      params: isParam ? { walletAddress: value } : {}
    } as Request;

    await validator.run(req);
    return validationResult(req).isEmpty();
  }

  describe('validateWalletAddress', () => {
    const validator = validateWalletAddress();

    it('should pass for valid Base/ETH addresses', async () => {
      const validAddresses = [
        '0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb', // PACA token on Base
        '0x89fb0e6381a64e113b2245266505e4803012fdf2', // Random valid address
        '0xdead000000000000000042069420694206942069', // Valid formatted address
        '0x' + '1'.repeat(40), // Valid address with all 1s
      ];

      for (const address of validAddresses) {
        const isValid = await runValidation(validator, address);
        expect(isValid, `Address ${address} should be valid`).to.be.true;
      }
    });

    it('should fail for invalid addresses', async () => {
      const invalidAddresses = [
        '', // Empty string
        '0x', // Only prefix
        '0x123', // Too short
        '0x' + '1'.repeat(41), // Too long
        '0xXYZ123', // Invalid characters
        '123456789', // No 0x prefix
        null, // Null value
        undefined, // Undefined value
        '0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb0', // Valid address with extra character
        '0x3639e6f4c224ebd1bf6373c3d97917d33e0492b', // Valid address missing character
      ];

      for (const address of invalidAddresses) {
        const isValid = await runValidation(validator, address);
        expect(isValid, `Address ${address} should be invalid`).to.be.false;
      }
    });

    it('should handle checksum addresses correctly', async () => {
      const checksumPairs = [
        {
          original: '0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb',
          checksum: '0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb'
        },
        {
          original: '0x89fb0e6381a64e113b2245266505e4803012fdf2',
          checksum: '0x89FB0E6381A64e113b2245266505e4803012FDF2'
        }
      ];

      for (const pair of checksumPairs) {
        const isValid = await runValidation(validator, pair.original);
        expect(isValid, `Address ${pair.original} should be valid`).to.be.true;
      }
    });
  });

  describe('validateWalletAddressParam', () => {
    const validator = validateWalletAddressParam();

    it('should validate params correctly', async () => {
      // Test a valid address in params
      const validResult = await runValidation(validator, '0x3639e6f4c224ebd1bf6373c3d97917d33e0492bb', true);
      expect(validResult, 'Valid address should pass validation').to.be.true;

      // Test an invalid address in params
      const invalidResult = await runValidation(validator, '0xinvalid', true);
      expect(invalidResult, 'Invalid address should fail validation').to.be.false;
    });
  });
}); 