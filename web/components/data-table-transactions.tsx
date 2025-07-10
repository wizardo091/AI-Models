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
import { ChevronDown, ChevronUp } from "lucide-react";
import { getRelativeTime } from "@/lib/utils";
import { formatCurrency } from "@/lib/numbers";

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

const Header = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div className={`text-right py-2 pr-[24px] text-lg ${className}`}>
      {children}
    </div>
  );
};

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

  const getTransactionType = (tx: Transaction, userAddress: string) => {
    if (!userAddress) return "Transfer";

    const fromUser = tx.from.toLowerCase() === userAddress.toLowerCase();
    const toUser = tx.to.toLowerCase() === userAddress.toLowerCase();

    if (fromUser && toUser) return "Self";
    if (toUser) return "Buy";
    if (fromUser) return "Sell";
    return "Transfer";
  };

  // Column definitions
  const columns: ColumnDef<Transaction>[] = [
    {
      accessorKey: "tokenSymbol",
      header: ({ column }) => {
        return <Header className="!text-left pl-2">AI Model</Header>;
      },
      cell: ({ row }) => {
        const tx = row.original;
        return <div className="text-left">{tx.tokenSymbol}</div>;
      },
    },
    {
      accessorKey: "timeStamp",
      header: ({ column }) => {
        return <Header>Time</Header>;
      },
      cell: ({ row }) => (
        <div className="text-left">
          {getRelativeTime(row.getValue("timeStamp"))}
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: ({ column }) => {
        return <Header>Type</Header>;
      },
      cell: ({ row }) => {
        const tx = row.original;
        const transactionType = showAllUsers
          ? "Swap"
          : getTransactionType(tx, address || "");

        return (
          <div
            className={`text-left ${
              transactionType === "Buy"
                ? "text-green-400"
                : transactionType === "Sell"
                  ? "text-red-400"
                  : "text-gray-400"
            }`}
          >
            {transactionType}
          </div>
        );
      },
    },
    {
      accessorKey: "hash",
      header: ({ column }) => {
        return <Header>Hash</Header>;
      },
      cell: ({ row }) => (
        <a
          href={`https://basescan.org/tx/${row.getValue("hash")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 text-left"
        >
          {formatAddress(row.getValue("hash"))}
        </a>
      ),
    },
    {
      accessorKey: "value",
      header: ({ column }) => {
        return <Header>Amount</Header>;
      },
      cell: ({ row }) => {
        const tx = row.original;
        const formattedValue = formatValue(tx.value, tx.tokenDecimal, "");
        const numericValue = parseFloat(formattedValue.replace(/[^\d.]/g, ""));

        return (
          <div>
            {formatCurrency(numericValue, 4)}{" "}
            <span className="text-white/50 hidden md:inline">
              {tx.tokenSymbol}
            </span>
          </div>
        );
      },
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
        <div className="text-[#FFFFFF50]">Loading transactions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-64 flex flex-col items-center justify-center">
        <div className="text-[#FF5252]">Error loading transactions</div>
        <div className="text-[#FFFFFF80] mt-2 max-w-md text-center">
          {error}
        </div>
        <button
          onClick={() => {
            setError(null);
          }}
          className="mt-4 px-4 py-2 bg-[#FFFFFF20] rounded-md hover:bg-[#FFFFFF30] transition-colors"
        >
          Try Again
        </button>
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
          <span className="text-[#FFFFFF50]">
            Transactions ({transactions?.length ?? 0})
          </span>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="px-6">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-[#151515] font-bold"
                >
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id} className="py-2">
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
            <TableBody className="bg-transparent">
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className="backdrop-blur-[8px] bg-[#FFFFFF04] text-lg"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="py-4 text-left">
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
              <TableRow className="text-base bg-[#151515]">
                <TableHead className="text-left py-4 pl-3">Type</TableHead>
                <TableHead className="whitespace-nowrap pr-4 text-right">
                  Hash
                </TableHead>
                <TableHead className="pr-4 text-right">Amount</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-transparent">
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <React.Fragment key={row.id}>
                    <TableRow
                      data-state={row.getIsSelected() && "selected"}
                      className="backdrop-blur-[8px] bg-[#FFFFFF04] text-white text-base"
                    >
                      <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[2].column.columnDef.cell,
                          row.getVisibleCells()[2].getContext()
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[3].column.columnDef.cell,
                          row.getVisibleCells()[3].getContext()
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
                      <TableRow className="backdrop-blur-[8px] bg-[#FFFFFF04] text-base">
                        <TableCell
                          colSpan={4}
                          style={{ borderLeft: "3px solid #484848" }}
                        >
                          <div className="grid grid-cols-1 gap-3">
                            <div className="flex justify-between items-center">
                              <div>AI Model</div>
                              <div className="font-bold">
                                {flexRender(
                                  row.getVisibleCells()[0].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[0].getContext()
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <div>Time</div>
                              <div className="font-bold">
                                {flexRender(
                                  row.getVisibleCells()[1].column.columnDef
                                    .cell,
                                  row.getVisibleCells()[1].getContext()
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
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
