"use client";

import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ENVS } from "@/configuration";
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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { HowWorksPopup } from "./Popup/HowWorksPopup";
import { MarketCapFilterPopup } from "./Popup/MarketCapFilterPopup";
import PrimaryButton from "./PrimaryButton";
import SecondaryButton from "./SecondaryButton";

type Item = {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  AgentToken: string;
  website: string;
  Singularity?: string;
  isGraduated?: boolean;
  tokenAge?: number; // Age in days
};

const columns: ColumnDef<Item>[] = [
  {
    accessorKey: "Token",
    header: ({ column }) => {
      return (
        <div className="flex items-center justify-start">
          <Button
            className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            AI Model Token
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        </div>
      );
    },
    cell: ({ row }) => {
      const fullName = row.getValue("Token") as string;
      const model = fullName.replace("model ", "");
      const website = (row.getValue("website") as string) || "";

      const isGraduated = row.getValue("isGraduated") as boolean;
      const fillColor = isGraduated ? "#019701" : "#666666";
      const tokenAddress = isGraduated
        ? (row.getValue("AgentToken") as string)
        : (row.getValue("contractAddress") as string);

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
              <div className="flex items-center text-left gap-4">
                <Link href={`/${creator}/${urlModel}`}>
                  <img
                    src={row.getValue("imgurl")}
                    alt={fullName}
                    className="w-[64px] h-[64px] rounded-full"
                  />
                </Link>
                <div className="flex flex-col">
                  <Link
                    href={`/${creator}/${urlModel}`}
                    className="text-[21px] font-bold font-Ubuntu"
                  >
                    {model}
                  </Link>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center text-[14px] font-Ubuntu hover:bg-white/10 text-white rounded-[8px] backdrop-blur-[12px] bg-[#FFFFFF04] p-[2px] border-[#fff] border-opacity-20 border mt-1">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          navigator.clipboard.writeText(tokenAddress);
                          toast.success("Copied Token Address", {
                            style: { background: "#22c55e", color: "#fff" },
                            duration: 3000,
                          });
                        }}
                        className="flex items-center p-1 rounded-md"
                        title="Copy address"
                      >
                        <span className="truncate max-w-[120px] mr-1">
                          {tokenAddress?.slice(0, 6)}
                          ...
                          {tokenAddress?.slice(-4)}
                        </span>
                        {/* Clipboard Icon */}
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="9"
                            y="9"
                            width="13"
                            height="13"
                            rx="2"
                            ry="2"
                          ></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                      </button>
                    </div>
                    {/* Singularity Icon */}
                    <span className="inline-flex items-center">
                      <svg
                        width="25"
                        height="25"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                          fill={fillColor}
                        />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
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
            crossOrigin="anonymous"
            onError={(e) => {
              // If image fails to load, replace with default image
              e.currentTarget.src =
                "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
            }}
          />
          <div className="flex flex-col">
            <div className="text-[21px] font-bold font-Ubuntu">{model}</div>
            <div className="text-[14px] font-regular font-Ubuntu text-[#fff] rounded-[8px] backdrop-blur-[12px] bg-[#FFFFFF04] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-2 mt-1 w-fit">
              <span className="truncate max-w-[120px]">
                {(row.getValue("contractAddress") as string)?.slice(0, 6)}
                ...
                {(row.getValue("contractAddress") as string)?.slice(-4)}
              </span>
            </div>
          </div>
        </Link>
      );
    },
  },
  {
    accessorKey: "priceInPaca",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Price Paca
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <div className="text-[21px] text-right font-bold font-Ubuntu">
        {(() => {
          const value = Number(row.getValue("priceInPaca"));
          const fixed = value.toFixed(20).replace(/\.?0+$/, "");
          const parts = fixed.split(".");
          if (parts.length === 2) {
            const match = parts[1].match(/^(0+)([1-9]\d*)$/);
            if (match) {
              // Round to 5 places after the significant digits
              const significantDigits = match[2].slice(0, 5);
              return (
                <>
                  {parts[0]}.0<sup>{match[1].length}</sup>
                  {significantDigits}
                </>
              );
            }
            // If there are no leading zeros, but there are more than 5 digits after the decimal, round to 5 digits
            if (parts[1].length > 5) {
              return `${parts[0]}.${parts[1].slice(0, 5)}`;
            }
          }
          return fixed;
        })()}{" "}
        PACA
      </div>
    ),
  },
  {
    accessorKey: "priceInUSD",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Price USD
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        $
        {(() => {
          const value = Number(row.getValue("priceInUSD"));
          const fixed = value.toFixed(20).replace(/\.?0+$/, "");
          const parts = fixed.split(".");
          if (parts.length === 2) {
            const match = parts[1].match(/^(0+)([1-9]\d*)$/);
            if (match) {
              // Round to 5 places after the significant digits
              const significantDigits = match[2].slice(0, 5);
              return (
                <>
                  {parts[0]}.0<sup>{match[1].length}</sup>
                  {significantDigits}
                </>
              );
            }
          }
          return fixed;
        })()}
      </div>
    ),
  },
  {
    accessorKey: "MarketCap",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Market Cap
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("MarketCap")}
      </div>
    ),
    sortingFn: (rowA, rowB) => {
      const getMarketCapValue = (value: string) => {
        const num = parseFloat(value.replace(/[^0-9.]/g, ""));
        if (value.includes("K")) return num * 1000;
        if (value.includes("M")) return num * 1000000;
        if (value.includes("B")) return num * 1000000000;
        return num;
      };

      const valueA = getMarketCapValue(rowA.getValue("MarketCap"));
      const valueB = getMarketCapValue(rowB.getValue("MarketCap"));

      return valueA - valueB;
    },
  },
  {
    accessorKey: "isGraduated",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Singularity
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const isGraduated = row.getValue("isGraduated") as boolean;
      const fillColor = isGraduated ? "#019701" : "#666666";
      return (
        <span className="inline-flex items-center">
          <svg
            width="50"
            height="50"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
              fill={fillColor}
            />
          </svg>
        </span>
      );
    },
  },
  {
    accessorKey: "hrChg24",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          24hr Change
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const change = row.getValue("hrChg24") as string;
      const value = parseFloat(change.replace("%", ""));
      const isNegative = value < 0;
      return (
        <div
          className={`text-[21px] font-bold font-Ubuntu ${isNegative ? "text-[#FF5252]" : "text-[#4CAF50]"}`}
        >
          {change}
        </div>
      );
    },
  },
  {
    accessorKey: "TVL",
    header: ({ column }) => {
      return (
        <Button
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          TVL
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("TVL")}
      </div>
    ),
  },
  {
    accessorKey: "Holders",
    header: ({ column }) => {
      return (
        <Button
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Holders
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => (
      <div className="text-[21px] font-bold font-Ubuntu">
        {row.getValue("Holders")}
      </div>
    ),
  },
  {
    accessorKey: "imgurl",
    header: "Image URL",
    cell: ({ row }) => null,
  },
  {
    accessorKey: "contractAddress",
    header: "contractAddress",
    cell: ({ row }) => null,
  },
  {
    accessorKey: "AgentToken",
    header: "AgentToken",
    cell: ({ row }) => null,
  },
  { accessorKey: "website", header: "Website", cell: ({ row }) => null },
  {
    accessorKey: "creationDate",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Age (Days)
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const age: any = row.getValue("creationDate");
      return (
        <div className="text-[21px] font-bold font-Ubuntu">
          {age === "N/A" || age === null || age === undefined
            ? "N/A"
            : `${Math.floor((Date.now() - new Date(age).getTime()) / (1000 * 60 * 60 * 24))}`}
        </div>
      );
    },
  },
];
type MarketCapFilter = {
  operator: "<" | ">" | "=";
  value: string;
};
export function DataTable({ filterAuthor }: { filterAuthor?: string }) {
  const router = useRouter();
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "MarketCap", desc: true },
  ]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [rowSelection, setRowSelection] = useState({});
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [singularityFilter, setSingularityFilter] = useState<boolean>(false);
  const [isPopupOpen, setIsPopupOpen] = useState<boolean>(false);
  const [marketCapFilter, setMarketCapFilter] =
    useState<MarketCapFilter | null>(null);
  const [showMarketCapFilter, setShowMarketCapFilter] = useState(false);

  const fetchTokenList = async () => {
    try {
      setLoading(true);
      setError(null);
      const apiUrl = `${ENVS.API_URL}/tokens`;
      console.log("Fetching tokens from:", apiUrl);

      try {
        const response = await fetch(apiUrl, {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          cache: "no-cache",
          credentials: "omit", // Don't send cookies with the request
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error("API response not OK:", response.status, errorText);
          setError(
            `Failed to fetch tokens: ${response.status} ${errorText.substring(0, 100)}`
          );
          return;
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          console.error(
            "Response is not JSON:",
            contentType,
            text.substring(0, 200)
          );
          setError(`Received non-JSON response: ${contentType}`);
          return;
        }

        const data = await response.json();
        console.log("API response:", data);

        // Check if the response has a 'value' property containing the token array
        const tokens = data.value || data;

        if (!Array.isArray(tokens)) {
          console.error("Tokens is not an array:", tokens);
          setError("Tokens data is not in expected format");
          return;
        }

        console.log("Tokens processed:", tokens.length);
        const filteredTokens = filterAuthor
          ? tokens.filter((token: Item) => {
              const match = token.website?.match(
                /huggingface\.co\/([^/]+)\/([^/]+)/
              );
              if (match) {
                const creator = match[1];
                return creator === filterAuthor;
              }
              return false;
            })
          : tokens;
        setTokenList(filteredTokens);

        // Apply singularity filter if enabled
        const filteredTokens2 = singularityFilter
          ? filteredTokens.filter((token) => token.isGraduated === true)
          : filteredTokens;

        console.log("filteredTokens2", filteredTokens2);
        setTokenList(filteredTokens2);
      } catch (fetchError) {
        console.error("Fetch error:", fetchError);

        // Check if it might be a mixed content error
        if (
          window.location.protocol === "https:" &&
          apiUrl.startsWith("http:") &&
          !(fetchError instanceof TypeError)
        ) {
          setError(
            `Mixed content error: Secure page trying to load insecure API (${apiUrl}). Please update API_URL to use HTTPS.`
          );
        } else {
          setError(
            `Error fetching tokens: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`
          );
        }
      }
    } catch (error) {
      console.error("General error:", error);
      setError(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokenList();

    // Refresh data every 5 minutes
    const interval = setInterval(fetchTokenList, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [singularityFilter]);

  // Check for first-time visit on component mount
  useEffect(() => {
    // Check if popup has been shown before
    const hasPopupBeenShown = localStorage.getItem("howWorksPopupShown");

    if (!hasPopupBeenShown) {
      // If popup hasn't been shown, show it now
      setIsPopupOpen(true);
    }
  }, []);
  // Add this before the return statement
  const filteredTokens = useMemo(() => {
    let result = tokenList;

    // Apply author filter if exists
    if (filterAuthor) {
      result = result.filter((token: Item) => {
        const match = token.website?.match(/huggingface\.co\/([^/]+)\/([^/]+)/);
        if (match) {
          const creator = match[1];
          return creator === filterAuthor;
        }
        return false;
      });
    }

    // Apply singularity filter if enabled
    if (singularityFilter) {
      result = result.filter((token) => token.isGraduated === true);
    }

    // Apply market cap filter if exists
    if (marketCapFilter) {
      const filterValue = parseFloat(
        marketCapFilter.value.replace(/[^0-9.]/g, "")
      );
      if (!isNaN(filterValue)) {
        result = result.filter((token) => {
          const marketCapString = token.MarketCap;
          let marketCapValue = 0;

          if (marketCapString.includes("K")) {
            marketCapValue =
              parseFloat(marketCapString.replace(/[^0-9.]/g, "")) * 1000;
          } else if (marketCapString.includes("M")) {
            marketCapValue =
              parseFloat(marketCapString.replace(/[^0-9.]/g, "")) * 1000000;
          } else if (marketCapString.includes("B")) {
            marketCapValue =
              parseFloat(marketCapString.replace(/[^0-9.]/g, "")) * 1000000000;
          } else {
            marketCapValue = parseFloat(
              marketCapString.replace(/[^0-9.]/g, "")
            );
          }

          if (isNaN(marketCapValue)) return false;

          switch (marketCapFilter.operator) {
            case "<":
              return marketCapValue < filterValue;
            case ">":
              return marketCapValue > filterValue;
            case "=":
              return marketCapValue === filterValue;
            default:
              return true;
          }
        });
      }
    }

    return result;
  }, [tokenList, filterAuthor, singularityFilter, marketCapFilter]);
  // Handle closing the popup
  const handleClosePopup = () => {
    setIsPopupOpen(false);
    // Set flag in localStorage to remember that it's been shown
    localStorage.setItem("howWorksPopupShown", "true");
  };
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
    isGraduated: false,
    contractAddress: false,
    AgentToken: false,
    website: false,
  });

  // Create table with explicit column definitions
  const table = useReactTable({
    data: filteredTokens,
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

  if (loading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FFFFFF50]">
          Loading tokens...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-64 flex flex-col items-center justify-center">
        <div className="text-[21px] font-bold font-Ubuntu text-[#FF5252]">
          Error loading tokens
        </div>
        <div className="text-[16px] font-Ubuntu text-[#FFFFFF80] mt-2 max-w-md text-center">
          {error}
        </div>
        <button
          onClick={fetchTokenList}
          className="mt-4 px-4 py-2 bg-[#FFFFFF20] rounded-md hover:bg-[#FFFFFF30] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Toaster position="bottom-right" />
      <div className="rounded-md">
        <div className="flex flex-row md:flex-row justify-between w-full gap-2 md:gap-4">
          {/* Left Buttons */}
          <div className="flex flex-row flex-wrap gap-2">
            {marketCapFilter ? (
              <PrimaryButton
                name="Market Cap"
                onClick={() => setShowMarketCapFilter(true)}
              />
            ) : (
              <SecondaryButton
                name="Market Cap"
                onClick={() => setShowMarketCapFilter(true)}
              />
            )}
            {singularityFilter ? (
              <PrimaryButton
                name="Singularity"
                onClick={() => setSingularityFilter(false)}
              />
            ) : (
              <SecondaryButton
                name="Singularity"
                onClick={() => setSingularityFilter(true)}
              />
            )}
          </div>
          {/* Right Button */}
          <div className="flex flex-row gap-2">
            <SecondaryButton
              name="Learn How It Works"
              onClick={() => setIsPopupOpen(true)}
            />
          </div>
        </div>
        {/* Desktop View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader className="text-right px-6">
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
                    className="backdrop-blur-[12%]  border border-[#FFFFFF20]"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        style={{
                          backgroundColor: "rgba(255, 255, 255, 0.04)",
                        }}
                        key={cell.id}
                        className="py-4  backdrop-blur-[12%]"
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
              <TableRow className="border-b border-[#FFFFFF20] bg-[#151515] pl-2 text-left font-regular font-Ubuntu text-[#FFFFFF50]">
                <TableHead className="text-[16px] pl-2">Token</TableHead>
                <TableHead className="text-[16px] pl-2">Price PACA</TableHead>
                <TableHead className="text-[16px] pl-2">Market Cap</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="!bg-transparent">
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <Fragment key={row.id}>
                    <TableRow
                      data-state={row.getIsSelected() && "selected"}
                      className="border backdrop-blur-[12px] bg-[#FFFFFF04] text-white"
                    >
                      <TableCell className="p-4">
                        <Link
                          href={(() => {
                            const fullName = row.getValue("Token") as string;
                            const model = fullName.replace("model ", "");
                            const website =
                              (row.getValue("website") as string) || "";
                            // Extract creator and model from website URL properly
                            let creator = model.split("-")[0];
                            if (website) {
                              const match = website.match(
                                /huggingface\.co\/([^/]+)\/([^/]+)/
                              );
                              if (match) {
                                creator = match[1];
                                const urlModel = match[2];
                                if (urlModel) {
                                  return `/${creator}/${urlModel}`;
                                }
                              }
                            }
                            // Fallback to default formatting
                            return `/${creator}/${model}`;
                          })()}
                          className="flex items-center gap-2"
                        >
                          <img
                            src={row.getValue("imgurl")}
                            alt={row.getValue("Token") as string}
                            className="w-[32px] h-[32px] rounded-full"
                            crossOrigin="anonymous"
                            onError={(e) => {
                              e.currentTarget.src =
                                "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
                            }}
                          />
                          <div className="flex flex-col">
                            <div className="text-[14px] text-left font-bold font-Ubuntu">
                              {(row.getValue("Token") as string).replace(
                                "model ",
                                ""
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center text-[14px] font-Ubuntu hover:bg-white/10 text-white rounded-[8px] backdrop-blur-[12px] bg-[#FFFFFF04] p-[2px] border-[#fff] border-opacity-20 border mt-1">
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    navigator.clipboard.writeText(
                                      (row.getValue("isGraduated") as boolean)
                                        ? (row.getValue("AgentToken") as string)
                                        : (row.getValue(
                                            "contractAddress"
                                          ) as string)
                                    );
                                    toast.success("Copied Token Address", {
                                      style: {
                                        background: "#22c55e",
                                        color: "#fff",
                                      },
                                      duration: 3000,
                                    });
                                  }}
                                  className="flex items-center p-1 rounded-md"
                                  title="Copy address"
                                >
                                  <span className="truncate max-w-[120px] mr-1">
                                    {((row.getValue("isGraduated") as boolean)
                                      ? (row.getValue("AgentToken") as string)
                                      : (row.getValue(
                                          "contractAddress"
                                        ) as string)
                                    )?.slice(0, 4)}
                                    ...
                                    {((row.getValue("isGraduated") as boolean)
                                      ? (row.getValue("AgentToken") as string)
                                      : (row.getValue(
                                          "contractAddress"
                                        ) as string)
                                    )?.slice(-3)}
                                  </span>
                                  {/* Clipboard Icon */}
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <rect
                                      x="9"
                                      y="9"
                                      width="13"
                                      height="13"
                                      rx="2"
                                      ry="2"
                                    ></rect>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                  </svg>
                                </button>
                              </div>
                              {/* Singularity Icon */}
                              <span className="inline-flex items-center">
                                <svg
                                  width="25"
                                  height="25"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                >
                                  <path
                                    d="M10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z"
                                    fill={
                                      (row.getValue("isGraduated") as boolean)
                                        ? "#019701"
                                        : "#666666"
                                    }
                                  />
                                </svg>
                              </span>
                            </div>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex justify-between items-center">
                          <div className="text-[14px] text-left font-bold font-Ubuntu">
                            {(() => {
                              const value = Number(row.getValue("priceInPaca"));
                              const fixed = value
                                .toFixed(20)
                                .replace(/\.?0+$/, "");
                              const parts = fixed.split(".");
                              if (parts.length === 2) {
                                const match =
                                  parts[1].match(/^(0+)([1-9]\d*)$/);
                                if (match) {
                                  const significantDigits = match[2].slice(
                                    0,
                                    5
                                  );
                                  return (
                                    <>
                                      {parts[0]}.0
                                      <sup>{match[1].length}</sup>
                                      {significantDigits}
                                    </>
                                  );
                                }
                                // If there are no leading zeros, but there are more than 5 digits after the decimal, round to 5 digits
                                if (parts[1].length > 5) {
                                  return `${parts[0]}.${parts[1].slice(0, 5)}`;
                                }
                              }
                              return fixed;
                            })()}{" "}
                            PACA
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="text-[14px] text-left font-bold font-Ubuntu">
                          {row.getValue("MarketCap")}
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <Button
                          variant="ghost"
                          onClick={() => toggleRowExpansion(row.id)}
                          className="p-0 h-auto"
                        >
                          {expandedRows[row.id] ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expandedRows[row.id] && (
                      <TableRow className="border border-[#FFFFFF20] backdrop-blur-[12px] bg-[#FFFFFF04] text-white">
                        <TableCell
                          colSpan={4}
                          className="p-4 border border-[#FFFFFF20]"
                          style={{ borderLeft: "3px solid #484848" }}
                        >
                          <div className="grid grid-cols-1 gap-3">
                            {/* Price in USD */}
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] font-regular font-Ubuntu text-[#FFF]">
                                Price USD
                              </span>
                              <div className="text-[14px] font-bold font-Ubuntu">
                                $
                                {(() => {
                                  const value = Number(
                                    row.getValue("priceInUSD")
                                  );
                                  const fixed = value
                                    .toFixed(20)
                                    .replace(/\.?0+$/, "");
                                  const parts = fixed.split(".");
                                  if (parts.length === 2) {
                                    const match =
                                      parts[1].match(/^(0+)([1-9]\d*)$/);
                                    if (match) {
                                      const significantDigits = match[2].slice(
                                        0,
                                        5
                                      );
                                      return (
                                        <>
                                          {parts[0]}.0
                                          <sup>{match[1].length}</sup>
                                          {significantDigits}
                                        </>
                                      );
                                    }
                                    // If there are no leading zeros, but there are more than 5 digits after the decimal, round to 5 digits
                                    if (parts[1].length > 5) {
                                      return `${parts[0]}.${parts[1].slice(0, 5)}`;
                                    }
                                  }
                                  return fixed;
                                })()}
                              </div>
                            </div>

                            {/* 24hr Change */}
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] font-regular font-Ubuntu text-[#FFF]">
                                24hr Change
                              </span>
                              <div
                                className={`text-[14px] font-bold font-Ubuntu ${
                                  parseFloat(
                                    (row.getValue("hrChg24") as string).replace(
                                      "%",
                                      ""
                                    )
                                  ) < 0
                                    ? "text-[#FF5252]"
                                    : "text-[#4CAF50]"
                                }`}
                              >
                                {row.getValue("hrChg24")}
                              </div>
                            </div>

                            {/* TVL */}
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] font-regular font-Ubuntu text-[#FFF]">
                                TVL
                              </span>
                              <div className="text-[14px] font-bold font-Ubuntu">
                                {row.getValue("TVL")}
                              </div>
                            </div>

                            {/* Holders */}
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] font-regular font-Ubuntu text-[#FFF]">
                                Holders
                              </span>
                              <div className="text-[14px] font-bold font-Ubuntu">
                                {row.getValue("Holders")}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-[#FFFFFF50] text-[14px]"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-end space-x-2 py-4">
        <p className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
          {(() => {
            const pageSize = table.getState().pagination.pageSize;
            const pageIndex = table.getState().pagination.pageIndex;
            const total = table.getRowCount();
            const start = total === 0 ? 0 : pageIndex * pageSize + 1;
            const end = Math.min(total, (pageIndex + 1) * pageSize);
            return (
              <>
                Showing{" "}
                <span className="text-white">
                  {start}-{end}
                </span>{" "}
                of <span className="text-white">{total}</span> results
              </>
            );
          })()}
        </p>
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

      {/* Popups */}
      <HowWorksPopup
        isOpen={isPopupOpen}
        onClose={handleClosePopup}
        router={router}
      />
      <MarketCapFilterPopup
        isOpen={showMarketCapFilter}
        onClose={() => setShowMarketCapFilter(false)}
        onApply={(filter) => setMarketCapFilter(filter)}
        currentFilter={marketCapFilter}
      />
    </div>
  );
}
