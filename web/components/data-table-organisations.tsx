"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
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
import Link from "next/link";
import SecondaryButton from "./SecondaryButton";
import PrimaryButton from "./PrimaryButton";
import { HowWorksPopup } from "./Popup/HowWorksPopup";
import { MarketCapFilterPopup } from "./Popup/MarketCapFilterPopup";
type Item = {
  Token: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  contractAddress: string;
  website: string;
  Singularity?: string;
  isGraduated?: boolean;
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

    header: ({ column }) => {
      return (
        <Button
          className="text-[14px] font-bold md:text-[21px] lg:text-[21px] font-Ubuntu text-[#FFFFFF]"
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Organisation
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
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
                href={`/organisation/${creator}/`}
                className="flex items-center gap-4"
              >
                <img
                  src={row.getValue("imgurl")}
                  alt={fullName}
                  className="w-[64px] h-[64px] rounded-full"
                />
                <div className="flex flex-col">
                  <p className="text-[21px] font-bold font-Ubuntu">{model}</p>
                  <p className="text-[14px] font-regular font-Ubuntu text-[#fff] rounded-[8px] backdrop-blur-[12px] bg-[#FFFFFF04] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-2 mt-1 w-fit">
                    <div className="flex items-center gap-2"></div>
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
            crossOrigin="anonymous"
            onError={(e) => {
              // If image fails to load, replace with default image
              e.currentTarget.src =
                "https://huggingface.co/front/assets/huggingface_logo-noborder.svg";
            }}
          />
          <div className="flex flex-col">
            <p className="text-[21px] font-bold font-Ubuntu">{model}</p>
            <p className="text-[14px] font-regular font-Ubuntu text-[#fff] rounded-[8px] backdrop-blur-[12px] bg-[#FFFFFF04] p-[2px] border-[#fff] border-opacity-20 border-[1px] px-2 mt-1 w-fit">
              <span className="truncate max-w-[120px]">
                {(row.getValue("contractAddress") as string)?.slice(0, 6)}
                ...
                {(row.getValue("contractAddress") as string)?.slice(-4)}
              </span>
            </p>
          </div>
        </Link>
      );
    },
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

      return (
        <div className="text-[21px] font-bold font-Ubuntu">
          {isGraduated ? (
            <img src="/singularity-check.svg" className="w-auto h-[50px]" />
          ) : (
            <div className="text-[21px] font-bold font-Ubuntu">No</div>
          )}
        </div>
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
  websiteColumn,
];
type MarketCapFilter = {
  operator: "<" | ">" | "=";
  value: string;
};
export function DataTableOrganisations({
  filterAuthor,
}: {
  filterAuthor?: string;
}) {
  const [tokenList, setTokenList] = useState<Item[]>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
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

        // Process tokens to extract creators from website URLs
        // First extract creators from all tokens
        const processedTokens = tokens.map((token: Item) => {
          const website = token.website || "";
          const match = website.match(/huggingface\.co\/([^/]+)\/([^/]+)/);

          if (match) {
            // Extract creator from the URL
            const creator = match[1];
            return {
              ...token,
              creator: creator,
            };
          }

          // If no match, use the first part of the token name as fallback
          const fullName = token.Token || "";
          const model = fullName.replace("model ", "");
          const creator = model.split("-")[0];

          return {
            ...token,
            creator: creator,
          };
        });

        // Get unique creators
        const uniqueCreators = Array.from(
          new Set(processedTokens.map((token: any) => token.creator))
        ).map((creator) => {
          // Find the first token for this creator to use as representative
          const representativeToken = processedTokens.find(
            (token: any) => token.creator === creator
          );
          return {
            creator: creator,
            // Include any other relevant information from the representative token
            Token: creator,
            MarketCap: representativeToken?.MarketCap || "0",
            hrChg24: representativeToken?.hrChg24 || "0%",
            imgurl: representativeToken?.imgurl || "",
            TVL: representativeToken?.TVL || "0",
            Holders: representativeToken?.Holders || "0",
            contractAddress: representativeToken?.contractAddress || "",
            website: representativeToken?.website || "",
          };
        });

        // Apply initial filtering if filterAuthor is provided
        const filteredTokens = filterAuthor
          ? processedTokens.filter((token: Item) => {
              const match = token.website?.match(
                /huggingface\.co\/([^/]+)\/([^/]+)/
              );
              if (match) {
                const creator = match[1];
                return creator === filterAuthor;
              }
              return false;
            })
          : processedTokens;

        // Apply singularity filter if enabled
        const finalFilteredTokens = singularityFilter
          ? filteredTokens.filter((token) => token.isGraduated === true)
          : filteredTokens;

        console.log("Filtered tokens:", finalFilteredTokens.length);
        console.log("processedTokens tokens:", processedTokens);
        console.log("uniqueCreators tokens:", uniqueCreators);

        setTokenList(uniqueCreators);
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
    contractAddress: false,
    website: false,
    TVL: false,
    MarketCap: false,
    isGraduated: false,
    hrChg24: false,
    Holders: false,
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
          Loading organisations...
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
      <div className="rounded-md">
        {/* <div className="flex flex-row md:flex-row justify-between w-full gap-2 md:gap-4">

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

          <HowWorksPopup isOpen={isPopupOpen} onClose={handleClosePopup} />

          <div className="flex flex-row gap-2">
            <SecondaryButton
              name="Learn How It Works"
              onClick={() => setIsPopupOpen(true)}
            />
          </div>
        </div> */}
        {/* Desktop View */}
        <div className="hidden md:block h-[100vh] overflow-y-auto">
          <Table>
            <TableHeader
              style={{
                borderLeft: "1px !important",
              }}
            >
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
                        style={{ borderLeft: "3px solid #484848" }}
                        key={header.id}
                        className="text-[14px] font-regular font-Ubuntu !border-l-[3px] text-[#FFFFFF50] !bg-[#151515]"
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
                          borderLeft: "3px solid #484848",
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
              <TableRow className="border-b border-[#FFFFFF20] bg-[#000000]">
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Token
                </TableHead>
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Market Cap
                </TableHead>
                <TableHead className="text-[14px] font-regular font-Ubuntu text-[#FFFFFF50]">
                  Singularity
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
                      className="border backdrop-blur-[12px] bg-[#FFFFFF04] text-white"
                    >
                      <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[0].column.columnDef.cell,
                          row.getVisibleCells()[0].getContext()
                        )}
                      </TableCell>
                      {/* <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[1].column.columnDef.cell,
                          row.getVisibleCells()[1].getContext()
                        )}
                      </TableCell> */}
                      {/* <TableCell className="py-4">
                        {flexRender(
                          row.getVisibleCells()[2].column.columnDef.cell,
                          row.getVisibleCells()[2].getContext()
                        )}
                      </TableCell> */}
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
                      <TableRow className="border border-[#FFFFFF20] backdrop-blur-[12px] bg-[#FFFFFF04] text-white">
                        <TableCell
                          colSpan={4}
                          className="p-4 border border-[#FFFFFF20]"
                        >
                          <div className="grid grid-cols-1 gap-4">
                            {row
                              .getVisibleCells()
                              .slice(3)
                              .map((cell, index) => {
                                // Skip hidden columns
                                if (
                                  cell.column.id === "imgurl" ||
                                  cell.column.id === "contractAddress" ||
                                  cell.column.id === "MarketCap" ||
                                  cell.column.id === "isGraduated" ||
                                  cell.column.id === "hrChg24" ||
                                  cell.column.id === "TVL" ||
                                  cell.column.id === "website"
                                ) {
                                  return null;
                                }

                                return (
                                  <div
                                    key={cell.id}
                                    className="flex justify-between items-center"
                                  >
                                    <span className="text-[14px] font-regular font-Ubuntu text-[#FFF]">
                                      {/* {cell.column.columnDef.header as string} */}
                                      {typeof cell.column?.columnDef.header ===
                                      "function"
                                        ? (cell.column.columnDef.header(
                                            cell.column.id as any
                                          )?.props?.children?.[0] as string)
                                        : (cell.column?.columnDef
                                            .header as string)}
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
      <MarketCapFilterPopup
        isOpen={showMarketCapFilter}
        onClose={() => setShowMarketCapFilter(false)}
        onApply={(filter) => setMarketCapFilter(filter)}
        currentFilter={marketCapFilter}
      />
    </div>
  );
}
