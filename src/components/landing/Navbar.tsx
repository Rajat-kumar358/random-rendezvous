import { Link } from "react-router-dom";
import { Shield, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";

const Navbar = () => {
  const { theme, setTheme } = useTheme();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-vault-navy-deep/80 backdrop-blur-xl border-b border-border/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold-gradient flex items-center justify-center">
            <Shield className="w-4 h-4 text-accent-foreground" />
          </div>
          <span className="text-lg font-display font-bold" style={{ color: "hsl(45 100% 96%)" }}>
            DocVault
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {["Features", "Security", "Pricing"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="text-sm font-medium transition-colors hover:text-accent"
              style={{ color: "hsl(220 12% 60%)" }}
            >
              {item}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="text-white hover:bg-white/10"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </Button>

          <Link
            to="/login"
            className="text-sm font-medium transition-colors hover:text-accent"
            style={{ color: "hsl(220 12% 70%)" }}
          >
            Sign In
          </Link>
          <Link to="/signup">
            <button className="h-9 px-5 rounded-full bg-accent text-accent-foreground text-sm font-semibold hover:brightness-110 transition-all">
              Get Started
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
