// app/api/simulateSwap/route.ts
import { formatEther, parseEther, toBigInt } from 'ethers';
import { NextRequest } from 'next/server';


const ETHERSCAN_API_KEY = process.env.NEXT_PUBLIC_BASESCAN_API_KEY!;
const ETHERSCAN_V2_URL = 'https://api.etherscan.io/v2/api';
const BASE_CHAIN_ID = 8453;
const TAX_BPS = 100; // 1% = 100 basis points
const TAX_DIVISOR = 10000; // 10000 basis points = 100%

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pairAddress = searchParams.get('pairAddress');
    const inputAmount = searchParams.get('inputAmount');
    const isBuy = searchParams.get('isBuy');

    if (!pairAddress || !inputAmount || !isBuy) {
      return Response.json({ outputAmount: '0', error: 'Invalid params' }, { status: 400 });
    }

    // Etherscan V2 API call to getReserves
    const data = '0x0902f1ac'; // getReserves()
    const url = `${ETHERSCAN_V2_URL}?chainid=${BASE_CHAIN_ID}&module=proxy&action=eth_call&to=${pairAddress}&data=${data}&tag=latest&apikey=${ETHERSCAN_API_KEY}`;
    const resp = await fetch(url);
    const json = await resp.json();

    if (!json.result) {
      return Response.json({ outputAmount: '0', error: 'Etherscan error' }, { status: 500 });
    }

    // Decode the result (reserve0, reserve1, blockTimestampLast)
    const result = json.result;
    const reserve0 = toBigInt('0x' + result.slice(2, 66));
    const reserve1 = toBigInt('0x' + result.slice(66, 130));
    // const blockTimestampLast = parseInt(result.slice(130, 138), 16);

    // Bonding curve math
    const k = reserve0 * reserve1;
    const amountIn = parseEther(inputAmount);
    // Subtract 1% tax (1% of amountIn)
    const txFee = (amountIn * BigInt(TAX_BPS)) / BigInt(TAX_DIVISOR);
    const amount = amountIn - txFee;

    let outputAmount: bigint;
    if (isBuy === 'true') {
      const newReserve1 = reserve1 + amount;
      const newReserve0 = k / newReserve1;
      outputAmount = reserve0 - newReserve0;
    } else {
      const newReserve0 = reserve0 + amount;
      const newReserve1 = k / newReserve0;
      outputAmount = reserve1 - newReserve1;
    }

    const formatted = formatEther(outputAmount);

    return Response.json({ outputAmount: formatted });
  } catch (error: any) {
    return Response.json({ outputAmount: '0', error: error.message }, { status: 500 });
  }
}