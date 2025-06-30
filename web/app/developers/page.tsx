"use client";

import { DataTableOrganisations } from "@/components/data-table-organisations";

export default function Organisations() {
  return (
    <div className="flex flex-col lg:flex-row justify-between gap-4 mt-40 lg:mt-32 w-full">
      {/* Left Column */}
      <div className="flex flex-col gap-4 w-full">
        {/* Data Table */}
        <div className="w-full overflow-x-auto">
          <DataTableOrganisations />
        </div>
      </div>
    </div>
  );
}
