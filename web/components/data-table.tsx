"use client";

import { useState, useEffect } from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";

import { readContract } from "@wagmi/core";
import { Abi, type Address } from "viem";
import Bonding from "@/abi/Bonding.json";
import { ENVS } from "@/configuration";
import { config } from "@/app/client-layout";
import { ITokenInfo } from "@/lib/interface";
import { extractTokenData, fetchModelData } from "@/lib/helper";

type Item = {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
};

const columns: ColumnDef<Item>[] = [
  {
    accessorKey: "Token",
    header: "Token",
    cell: ({ row }) => (
      <Link href={`/model/${row.index}`} className="flex items-center gap-2">
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-[64px] h-[64px] rounded-full"
        />
        <div className="flex flex-col">
          <p className="text-[21px]  font-bold  font-Ubuntu">
            {row.getValue("Token")}
          </p>
          <p className="text-[14px] font-regular   font-Ubuntu">
            {row.getValue("contractAddress")}
          </p>
        </div>
      </Link>
    ),
  },
  {
    accessorKey: "MarketCap",
    header: "Market Cap",
    cell: ({ row }) => (
      <div className="capitalize  font-bold  font-Ubuntu">
        {row.getValue("MarketCap")}
      </div>
    ),
  },
  {
    accessorKey: "hrChg24",
    header: "24hr Change",
    cell: ({ row }) => {
      const change = row.getValue("hrChg24") as string;
      const isPositive = parseFloat(change.replace("%", "")) > 0; // Remove '%' and check if it's positive

      return (
        <div
          className={`capitalize font-bold font-Ubuntu ${isPositive ? "text-green-500" : "text-red-500"}`}
        >
          {change}
        </div>
      );
    },
  },
  {
    accessorKey: "imgurl",
    header: "Image URL",

    cell: ({ row }) => (
      <div className="capitalize">{row.getValue("imgurl")}</div>
    ),
  },
  {
    accessorKey: "contractAddress",
    header: "contractAddress",

    cell: ({ row }) => (
      <div className="capitalize">{row.getValue("contractAddress")}</div>
    ),
  },

  {
    accessorKey: "TVL",
    header: "TVL",
    cell: ({ row }) => (
      <div className="capitalize  font-bold  font-Ubuntu">
        {row.getValue("TVL")}
      </div>
    ),
  },
  {
    accessorKey: "Holders",
    header: "Holders",
    cell: ({ row }) => (
      <div className="capitalize  font-bold  font-Ubuntu">
        {row.getValue("Holders")}
      </div>
    ),
  },
];

export function DataTable() {
  const router = useRouter();
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    imgurl: false,
    contractAddress: false,
  });
  const [rowSelection, setRowSelection] = useState({});

  // Helper function to read contract data
  const fetchTokenInfo = async (index: number) => {
    try {
      const tokenAddress = await readContract(config, {
        abi: Bonding.abi as Abi,
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        functionName: "tokenInfos",
        args: [BigInt(index)],
      });

      const tokenInfo = await readContract(config, {
        abi: Bonding.abi as Abi,
        address: ENVS.BONDING_CONTRACT_ADDRESS as `0x${string}`,
        functionName: "tokenInfo",
        args: [tokenAddress as Address],
      });

      return tokenInfo as ITokenInfo | undefined;
    } catch (error) {
      return undefined; // Stop fetching on error
    }
  };

  const fetchTokenList = async () => {
    let id = 0;
    const tokens: Item[] = [];

    // Fetch tokens in a loop
    while (true) {
      const tokenInfo = await fetchTokenInfo(id);
      if (!tokenInfo) break; // Stop if no token is found

      const url = `/api/holdercount?tokenAddress=${extractTokenData(tokenInfo, "token")}`;
      const response = await fetch(url);

      if (!response.ok) {
        console.error(
          "Failed to fetch token holder stats:",
          response.statusText
        );
        throw new Error("Failed to fetch token holder stats");
      }

      const holderCount = (await response.json()).holderCount;
      const modelData = await fetchModelData(
        extractTokenData(tokenInfo, "website") as string
      );

      tokens.push({
        Token: extractTokenData(tokenInfo, "name") as string,
        MarketCap: extractTokenData(tokenInfo, "marketCap")
          ? `$${(Number(extractTokenData(tokenInfo, "marketCap")) / 1e18).toFixed(2)}`
          : "$0",
        hrChg24:
          extractTokenData(tokenInfo, "price") &&
          extractTokenData(tokenInfo, "prevPrice")
            ? `${(
                ((Number(extractTokenData(tokenInfo, "price")) -
                  Number(extractTokenData(tokenInfo, "prevPrice"))) /
                  Number(extractTokenData(tokenInfo, "prevPrice"))) *
                100
              ).toFixed(2)}%`
            : "N/A",
        imgurl: modelData.authorData.avatarUrl,
        TVL: extractTokenData(tokenInfo, "liquidity")
          ? `$${(Number(extractTokenData(tokenInfo, "liquidity")) / 1e18).toFixed(2)}`
          : "$0",
        Holders: holderCount,
        contractAddress: extractTokenData(tokenInfo, "token") as string,
      });

      id++;
    }

    setTokenList(tokens);
  };

  useEffect(() => {
    fetchTokenList();
  }, []);

  const table = useReactTable({
    data: tokenList,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <div className="w-full">
      <div className="rounded-md  ">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] border-[#fff] border-opacity-20 border-[3px] bg-[#151515] px-4 "
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[8px] backdrop-blur-[42%] bg-cover p-[2px] border-[#fff] border-opacity-20 border-[3px] bg-[#151515] px-4"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
