import { useState } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DocumentGrid from "@/components/dashboard/DocumentGrid";

const DashboardPage = () => {
  const [activeFolder, setActiveFolder] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState({
    docType: "all",
    dateRange: "all",
    sortBy: "newest"
  });

  return (
    <div className="min-h-screen bg-background flex">
      <DashboardSidebar activeFolder={activeFolder} onFolderChange={setActiveFolder} />
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader 
          searchQuery={searchQuery} 
          onSearchChange={setSearchQuery}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          filters={filters}
          onFiltersChange={setFilters}
        />
        <main className="flex-1 p-6 overflow-auto">
          <DocumentGrid 
            activeFolder={activeFolder} 
            searchQuery={searchQuery}
            viewMode={viewMode}
            filters={filters}
          />
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;
