# hugging-face-launcher: Fork of Virtuals with ERC-7641 Integration

> figma: <https://www.figma.com/design/AvUZjse54tc3BqTG0qK7vU/Alpaca-Web-Hub?node-id=487-685&p=f&t=LcjQTM6Fvs5azXOP-0>

## Technical Specification

### 1.2 Scope
- Fork the Virtuals repository ([commit hash: <_>](https://github.com/Virtual-Protocol/protocol-contracts)).
- Integrate the `ERC-7641` standard ([more details](https://github.com/ethereum/ERCs/blob/master/ERCS/erc-7641.md)).
- Provide a robust and scalable smart contract system that supports both traditional Virtuals operations and the additional ERC-7641 features.


###  1.3 Assumptions
- The Virtuals repository is fully functional as a standalone system.
- `ERC-7641` integration does not break existing Virtuals features.
- We have access to the official or reference implementation of `ERC-7641`, or a specification that we can follow.
2. Background and Context

### 2.1 What is Virtuals?

Virtuals is a protocol that tokenizes AI agents. These agents feature autonomous planning, and on-chain wallet control, providing a plug-and-play integration layer for developers while ensuring on-chain provenance and revenue sharing for all contributors.

### 2.2 Overview of ERC-7641

ERC-7641 is an extension of ERC-20. It aims to define a standard interface for revenue sharing. (read more https://github.com/ethereum/ERCs/blob/master/ERCS/erc-7641.md)

### 3. High-Level Architecture

The goal is to replace the ERC-20 with ERC-7641

┌─────────────────────┐   ┌───────────────────────────┐
│      Frontend       │   │   Off-Chain Services/API  │
└─────────┬───────────┘   └────────────┬──────────────┘
          │                            │
          ▼                            ▼
 ┌───────────────────────┐     ┌───────────────────────┐
 │   Virtuals Contracts  │     │   Other DeFi/Tools    │
 │   (Forked + ERC-7641) │     │ (Optional Integration)│
 └───────────────────────┘     └───────────────────────┘

### 3.1 Modules / Contracts
– Original Virtuals logic.
– Replace Virtuals token with PACA token.
– Models tokens must be ERC-7641 tokens.

### 3.2 Data Flow
Same as in Virtuals except that:
- created tokens must have their ERC-7641 features disabled until the bonding curve is reached 


### 4.1 Testnets and Mainnet Plan
- Beta release (Base Sepolia): 14 Feb
- Alpha release (Base Mainnet): 21 Feb




