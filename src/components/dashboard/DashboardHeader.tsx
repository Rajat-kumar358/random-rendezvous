import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, Grid3X3, List, SlidersHorizontal, User, Settings, LogOut, X, Check, Sun, Moon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { authAPI, getAuthToken } from "@/services/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
  filters: {
    docType: string;
    dateRange: string;
    sortBy: string;
  };
  onFiltersChange: (filters: { docType: string; dateRange: string; sortBy: string }) => void;
}

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  profilePicture?: string;
}

const DashboardHeader = ({ 
  searchQuery, 
  onSearchChange,
  viewMode,
  onViewModeChange,
  filters,
  onFiltersChange
}: HeaderProps) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [showClearFilter, setShowClearFilter] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const fetchUser = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const userData = await authAPI.getMe(token);
          setUser(userData);
        } catch (err) {
          console.error("Failed to fetch user:", err);
        }
      }
    };
    fetchUser();
  }, []);

  // Check if any filters are active
  useEffect(() => {
    const hasFilters = filters.docType !== "all" || filters.dateRange !== "all" || filters.sortBy !== "newest";
    setShowClearFilter(hasFilters);
  }, [filters]);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleClearFilters = () => {
    onFiltersChange({
      docType: "all",
      dateRange: "all",
      sortBy: "newest"
    });
  };

  return (
    <header className="h-16 px-6 flex items-center gap-4 border-b border-border bg-card shrink-0">
      {/* Search */}
      <div className="flex-1 max-w-xl relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9 pr-9 bg-secondary/50 border-none"
          placeholder="Search documents, tags, notes..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Actions - Filter, Grid View, List View */}
      <div className="flex items-center gap-1">
        {/* Filter Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn(
                "text-muted-foreground",
                showClearFilter && "text-accent"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <div className="px-2 py-1.5">
              <p className="text-sm font-semibold">Filters</p>
            </div>
            <DropdownMenuSeparator />
            
            {/* Document Type Filter */}
            <div className="px-2 py-1.5">
              <p className="text-xs text-muted-foreground mb-1">Document Type</p>
              <DropdownMenuRadioGroup 
                value={filters.docType} 
                onValueChange={(value) => onFiltersChange({ ...filters, docType: value })}
              >
                <DropdownMenuRadioItem value="all">All Types</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="pdf">PDF</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="image">Images</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="document">Documents</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </div>
            
            <DropdownMenuSeparator />
            
            {/* Date Range Filter */}
            <div className="px-2 py-1.5">
              <p className="text-xs text-muted-foreground mb-1">Date Range</p>
              <DropdownMenuRadioGroup 
                value={filters.dateRange} 
                onValueChange={(value) => onFiltersChange({ ...filters, dateRange: value })}
              >
                <DropdownMenuRadioItem value="all">Any Time</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="today">Today</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="week">This Week</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="month">This Month</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="year">This Year</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </div>
            
            <DropdownMenuSeparator />
            
            {/* Sort By */}
            <div className="px-2 py-1.5">
              <p className="text-xs text-muted-foreground mb-1">Sort By</p>
              <DropdownMenuRadioGroup 
                value={filters.sortBy} 
                onValueChange={(value) => onFiltersChange({ ...filters, sortBy: value })}
              >
                <DropdownMenuRadioItem value="newest">Newest First</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="oldest">Oldest First</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name_asc">Name (A-Z)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="name_desc">Name (Z-A)</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="size">File Size</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </div>
            
            {showClearFilter && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleClearFilters} className="text-accent cursor-pointer">
                  <X className="w-4 h-4 mr-2" />
                  Clear Filters
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Grid View Button */}
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn(
            "text-muted-foreground",
            viewMode === "grid" && "text-accent bg-accent/10"
          )}
          onClick={() => onViewModeChange("grid")}
        >
          <Grid3X3 className="w-4 h-4" />
        </Button>

        {/* List View Button */}
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn(
            "text-muted-foreground",
            viewMode === "list" && "text-accent bg-accent/10"
          )}
          onClick={() => onViewModeChange("list")}
        >
          <List className="w-4 h-4" />
        </Button>
      </div>

      <div className="w-px h-6 bg-border" />

      {/* Notifications */}
      <Button variant="ghost" size="icon" className="relative text-muted-foreground">
        <Bell className="w-4 h-4" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full" />
      </Button>

      {/* Dark Mode Toggle */}
      <Button 
        variant="ghost" 
        size="icon" 
        className="text-muted-foreground"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </Button>

      {/* Avatar with dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold hover:ring-2 hover:ring-accent transition-all cursor-pointer">
            {user ? getInitials(user.name) : '?'}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <div className="px-2 py-1.5">
            <p className="text-sm font-medium">{user?.name || 'User'}</p>
            <p className="text-xs text-muted-foreground">{user?.email || ''}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
              <User className="w-4 h-4" />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
              <Settings className="w-4 h-4" />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut} className="text-red-500 cursor-pointer">
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
};

export default DashboardHeader;
