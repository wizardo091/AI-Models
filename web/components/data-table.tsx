"use client";

import * as React from "react";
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

const data: Data[] = [
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
  {
    AiModelOrganisation: "DeepSeek",
    MarketCap: "$170.10m",
    hrChg24: "+34.17%",
    imgurl: "./Deepseek.png",
    TVL: "$70.50m",
    Holders: "167,409",
    Downloads: "1,300,750",
    Models: "",
    contractAddress: "0x12....67890",
  },
];

export type Data = {
  AiModelOrganisation: string;
  MarketCap: string;
  hrChg24: string;
  imgurl: string;
  TVL: string;
  Holders: string;
  Downloads: string;
  Models: string;
  contractAddress: string;
};

export const columns: ColumnDef<Data>[] = [
  {
    accessorKey: "AiModelOrganisation",
    header: "AI Model Organisation",
    cell: ({ row }) => (
      <Link href={`/model`} className="flex items-center gap-2">
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-[64px] h-[64px] rounded-full"
        />
        <div className="flex flex-col">
          <p className="text-[21px]  font-bold  font-Ubuntu">
            {row.getValue("AiModelOrganisation")}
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
    cell: ({ row }) => (
      <div className="capitalize text-[#6FCFB2] font-bold  font-Ubuntu">
        {row.getValue("hrChg24")}
      </div>
    ),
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

  {
    accessorKey: "Downloads",
    header: "Downloads",
    cell: ({ row }) => (
      <div className="capitalize  font-bold  font-Ubuntu">
        {row.getValue("Downloads")}
      </div>
    ),
  },
  {
    accessorKey: "Models",
    header: "Models",
    cell: ({ row }) => (
      <div className="capitalize flex items-center ">
        {" "}
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-5 h-5 rounded-full"
        />
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-5 h-5 rounded-full"
        />
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-5 h-5 rounded-full"
        />
        <img
          src={row.getValue("imgurl")}
          alt={row.getValue("imgurl")}
          className="w-5 h-5 rounded-full"
        />
      </div>
    ),
  },
];

export function DataTable() {
  const router = useRouter();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({
      imgurl: false,
      contractAddress: false,
    });
  const [rowSelection, setRowSelection] = React.useState({});

  const table = useReactTable({
    data,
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
