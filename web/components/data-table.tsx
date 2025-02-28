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
import { ChevronDown, ChevronUp } from "lucide-react";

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
  website: string;
};

const websiteColumn: ColumnDef<Item> = {
  id: "website",
  accessorKey: "website",
  header: "Website",
  cell: ({ row }) => null,
};

const columns: ColumnDef<Item>[] = [
  {
    accessorKey: "Token",
    header: "Token",
    cell: ({ row }) => {
      const fullName = row.getValue("Token") as string;
      const model = fullName.replace("model ", "");
      const website = (row.getValue("website") as string) || "";

      // Extract creator and model from website URL properly
      let creator = model.split("-")[0];
      if (website) {
        const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
        if (match) {
          creator = match[1];
          // Use the model name from the URL if available
          const urlModel = match[2];
          if (urlModel) {
            return (
              <Link
                href={`/${creator}/${urlModel}`}
                className="flex items-center gap-4"
              >
                <img
                  src={row.getValue("imgurl")}
                  alt={fullName}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col">
                  <p className="text-[21px] font-bold font-Ubuntu">{model}</p>
                  <p className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                    {row.getValue("contractAddress")}
                  </p>
                </div>
              </Link>
            );
          }
        }
      }

      // Fallback to default formatting if website URL parsing fails
      return (
        <Link href={`/${creator}/${model}`} className="flex items-center gap-4">
          <img
            src={row.getValue("imgurl")}
            alt={fullName}
            className="w-[64px] h-[64px] rounded-full"
          />
          <div className="flex flex-col">
            <p className="text-[21px] font-bold font-Ubuntu">{model}</p>
            <p className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
              {row.getValue("contractAddress")}
            </p>
          </div>
        </Link>
      );
    },
  },
  {
    accessorKey: "MarketCap",
    header: "Market Cap",
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("MarketCap")}
      </div>
    ),
  },
  {
    accessorKey: "hrChg24",
    header: "24hr Change",
    cell: ({ row }) => {
      const change = row.getValue("hrChg24") as string;
      const isPositive = parseFloat(change.replace("%", "")) > 0;

      return (
        <div
          className={`text-[21px] font-bold font-Ubuntu ${isPositive ? "text-[#4CAF50]" : "text-[#FF5252]"}`}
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
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("TVL")}
      </div>
    ),
  },
  {
    accessorKey: "Holders",
    header: "Holders",
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("Holders")}
      </div>
    ),
  },
  websiteColumn,
];

export function DataTable() {
  const router = useRouter();
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState({});
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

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
      console.error("Error fetching token info for index", index);
      return undefined;
    }
  };

  const fetchTokenList = async () => {
    let id = 0;
    const tokens: Item[] = [];

    // Fetch tokens in a loop
    while (true) {
      const tokenInfo = await fetchTokenInfo(id);
      if (!tokenInfo) {
        break; // Stop if no token is found
      }

      try {
        const website = extractTokenData(tokenInfo, "website") as string;
        const modelData = await fetchModelData(website);
        const contractAddress = extractTokenData(tokenInfo, "token") as string;

        // Fetch holder count from Moralis API
        const holderResponse = await fetch(
          `/api/holdercount?tokenAddress=${contractAddress}`
        );
        const holderData = await holderResponse.json();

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
          Holders: holderData.holderCount?.toString() || "0",
          contractAddress: contractAddress,
          website: website,
        });
      } catch (error) {
        console.error("Error processing token at index", id);
      }

      id++;
    }

    setTokenList(tokens);
  };

  useEffect(() => {
    fetchTokenList();
  }, []);

  // Toggle row expansion
  const toggleRowExpansion = (rowId: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowId]: !prev[rowId],
    }));
  };

  // Define visible columns
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    imgurl: false,
    contractAddress: false,
    website: false,
  });

  // Create table with explicit column definitions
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
      <div className="rounded-md">
        {/* Desktop View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="border-b border-[#FFFFFF20]"
                >
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]"
                      >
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
                      <TableCell key={cell.id} className="py-4">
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
                    className="h-24 text-center text-[#FFFFFF50]"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile View */}
        <div className="md:hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-[#FFFFFF20]">
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Token
                </TableHead>
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Market Cap
                </TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <>
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      className="border border-[#FFFFFF20] backdrop-blur-sm bg-white/5 text-white"
                    >
                      <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[0].column.columnDef.cell,
                          row.getVisibleCells()[0].getContext()
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[1].column.columnDef.cell,
                          row.getVisibleCells()[1].getContext()
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        <Button
                          variant="ghost"
                          onClick={() => toggleRowExpansion(row.id)}
                          className="p-0 h-auto"
                        >
                          {expandedRows[row.id] ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expandedRows[row.id] && (
                      <TableRow className="border border-[#FFFFFF20] backdrop-blur-sm bg-white/5 text-white">
                        <TableCell colSpan={3} className="p-4">
                          <div className="grid grid-cols-1 gap-4">
                            {row
                              .getVisibleCells()
                              .slice(2)
                              .map((cell, index) => {
                                // Skip hidden columns
                                if (
                                  cell.column.id === "imgurl" ||
                                  cell.column.id === "contractAddress" ||
                                  cell.column.id === "website"
                                ) {
                                  return null;
                                }

                                return (
                                  <div
                                    key={cell.id}
                                    className="flex justify-between items-center"
                                  >
                                    <span className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                                      {cell.column.columnDef.header as string}
                                    </span>
                                    <div>
                                      {flexRender(
                                        cell.column.columnDef.cell,
                                        cell.getContext()
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="h-24 text-center text-[#FFFFFF50]"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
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
