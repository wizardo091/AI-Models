"use client";

import React, { useEffect, useState } from "react";
import { ENVS } from "@/configuration";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";

interface Transaction {
  hash: string;
  blockNumber: string;
  timeStamp: number;
  from: string;
  to: string;
  value: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
  contractAddress: string | null;
  gasUsed: string;
  gasPrice: string;
  txreceipt_status: string;
}

interface TransactionResponse {
  success: boolean;
  data: {
    transactions: Transaction[];
    totalCount: number;
    page: number;
    offset: number;
  };
  message: string;
}

interface DataTableTransactionsProps {
  address?: string;
  contractAddress?: string;
  showAllUsers?: boolean; // For models page - show all users' transactions
}

export function DataTableTransactions({
  address,
  contractAddress,
  showAllUsers = false,
}: DataTableTransactionsProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState({});

  const formatValue = (value: string, decimals: string, symbol: string) => {
    try {
      const divisor = Math.pow(10, parseInt(decimals));
      const formattedValue = parseFloat(value) / divisor;

      if (formattedValue < 0.0001 && formattedValue > 0) {
        return `< 0.0001 ${symbol}`;
      }

      return `${formattedValue.toFixed(4)} ${symbol}`;
    } catch (e) {
      return `${value} ${symbol}`;
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const getTransactionType = (tx: Transaction, userAddress: string) => {
    if (!userAddress) return "Transfer";

    const fromUser = tx.from.toLowerCase() === userAddress.toLowerCase();
    const toUser = tx.to.toLowerCase() === userAddress.toLowerCase();

    if (fromUser && toUser) return "Self";
    if (fromUser) return "Send";
    if (toUser) return "Receive";
    return "Transfer";
  };

  // Column definitions
  const columns: ColumnDef<Transaction>[] = [
    {
      accessorKey: "type",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Type
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const tx = row.original;
        return (
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              showAllUsers
                ? "bg-blue-600/20 text-blue-400"
                : getTransactionType(tx, address || "") === "Receive"
                  ? "bg-green-600/20 text-green-400"
                  : getTransactionType(tx, address || "") === "Send"
                    ? "bg-red-600/20 text-red-400"
                    : "bg-gray-600/20 text-gray-400"
            }`}
          >
            {showAllUsers ? "Swap" : getTransactionType(tx, address || "")}
          </span>
        );
      },
    },
    {
      accessorKey: "hash",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Hash
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <a
          href={`https://basescan.org/tx/${row.getValue("hash")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[21px] font-bold font-Ubuntu text-blue-400 hover:text-blue-300"
        >
          {formatAddress(row.getValue("hash"))}
        </a>
      ),
    },
    {
      accessorKey: "from",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            From
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <span className="text-[21px] font-bold font-Ubuntu text-white">
          {formatAddress(row.getValue("from"))}
        </span>
      ),
    },
    {
      accessorKey: "to",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            To
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <span className="text-[21px] font-bold font-Ubuntu text-white">
          {formatAddress(row.getValue("to"))}
        </span>
      ),
    },
    {
      accessorKey: "value",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Amount
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const tx = row.original;
        return (
          <span className="text-[21px] font-bold font-Ubuntu text-white">
            {formatValue(tx.value, tx.tokenDecimal, tx.tokenSymbol)}
          </span>
        );
      },
    },
    {
      accessorKey: "timeStamp",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Date
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <span className="text-[21px] font-bold font-Ubuntu text-[#FFFFFF50]">
          {formatDate(row.getValue("timeStamp"))}
        </span>
      ),
    },
    {
      accessorKey: "txreceipt_status",
      header: ({ column }) => {
        return (
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium ${
            row.getValue("txreceipt_status") === "1"
              ? "bg-green-600/20 text-green-400"
              : "bg-red-600/20 text-red-400"
          }`}
        >
          {row.getValue("txreceipt_status") === "1" ? "Success" : "Failed"}
        </span>
      ),
    },
  ];

  // Define visible columns
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  // Create table with explicit column definitions
  const table = useReactTable({
    data: transactions,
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

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!showAllUsers && !address) {
        setTransactions([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        let url: string;
        let params: Record<string, string> = {
          page: "1",
          offset: "100", // Load more data at once for pagination
        };

        if (showAllUsers && contractAddress) {
          // For models page - get all token swaps
          url = `${ENVS.API_URL}/transactions/token-swaps`;
          params.contractAddress = contractAddress;
        } else {
          // For portfolio page - get user's transactions
          url = `${ENVS.API_URL}/transactions/wallet`;
          params.address = address!;
          if (contractAddress) {
            params.contractAddress = contractAddress;
          }
        }

        const queryString = new URLSearchParams(params).toString();
        const response = await fetch(`${url}?${queryString}`);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data: TransactionResponse = await response.json();

        if (data.success) {
          console.log("data.data.transactions", data.data.transactions);
          setTransactions(data.data.transactions);
        } else {
          setError(data.message || "Failed to fetch transactions");
        }
      } catch (err) {
        console.error("Error fetching transactions:", err);
        setError("Failed to fetch transaction data");
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [address, contractAddress, showAllUsers]);

  // Toggle row expansion for mobile
  const toggleRowExpansion = (rowId: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [rowId]: !prev[rowId],
    }));
  };

  if (loading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FFFFFF50]">
          Loading transactions...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">{error}</p>
        <Button
          onClick={() => {
            setError(null);
          }}
          className="mt-4 rounded-[8px] backdrop-blur-[12px] bg-[#151515] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-4"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-[#FFFFFF50]">
          {showAllUsers
            ? "No transactions found for this token"
            : "No transactions found"}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="rounded-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4">
          <span className="text-[#FFFFFF50] font-regular text-[18px] md:text-[21px]">
            Transactions ({transactions?.length ?? 0})
          </span>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  style={{
                    borderColor: "rgba(255, 255, 255, 0.40)",
                  }}
                  className="border-b border-[#FFFFFF20] bg-[#151515]"
                >
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50] !bg-[#151515]"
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
            <TableBody className="!bg-transparent">
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.04)",
                      borderWidth: "0px",
                    }}
                    className="backdrop-blur-[12%] border border-[#FFFFFF20]"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        style={{
                          backgroundColor: "rgba(255, 255, 255, 0.04)",
                        }}
                        key={cell.id}
                        className="py-4 backdrop-blur-[12%]"
                      >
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
              <TableRow className="border-b border-[#FFFFFF20] bg-[#000000]">
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Type
                </TableHead>
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Hash
                </TableHead>
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Amount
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
                      className="border backdrop-blur-[12px] text-white"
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
                        {flexRender(
                          row.getVisibleCells()[4].column.columnDef.cell,
                          row.getVisibleCells()[4].getContext()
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
                      <TableRow className="border border-[#FFFFFF20] backdrop-blur-[12px] text-white">
                        <TableCell
                          colSpan={4}
                          className="p-4 border border-[#FFFFFF20]"
                        >
                          <div className="grid grid-cols-1 gap-4">
                            <div className="flex justify-between items-center">
                              <span className="text-[14px] font-regular font-Ubuntu text-[#FFF]">
                                From
                              </span>
                              <div>
                                {flexRender(
                                  row.getVisibleCells()[2].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[2].getContext()
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[14px] font-regular font-Ubuntu text-[#FFF]">
                                To
                              </span>
                              <div>
                                {flexRender(
                                  row.getVisibleCells()[3].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[3].getContext()
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[14px] font-regular font-Ubuntu text-[#FFF]">
                                Date
                              </span>
                              <div>
                                {flexRender(
                                  row.getVisibleCells()[5].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[5].getContext()
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[14px] font-regular font-Ubuntu text-[#FFF]">
                                Status
                              </span>
                              <div>
                                {flexRender(
                                  row.getVisibleCells()[6].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[6].getContext()
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={4}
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
            className="rounded-[8px] backdrop-blur-[12px] bg-[#151515] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-4"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[8px] backdrop-blur-[12px] bg-[#151515] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-4"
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
