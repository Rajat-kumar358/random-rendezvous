import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const Footer = () => {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";

  return (
    <footer className="py-12 px-6 border-t border-border/10" style={{ backgroundColor: isDarkMode ? "hsl(222 47% 7%)" : "hsl(220 16% 96%)" }}>
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-gold-gradient flex items-center justify-center">
            <Shield className="w-3.5 h-3.5 text-accent-foreground" />
          </div>
          <span className="font-display font-bold" style={{ color: "hsl(222 47% 11%)" }}>DocVault</span>
        </div>
        
        <p className="text-sm" style={{ color: isDarkMode ? "hsl(220 12% 60%)" : "hsl(220 10% 45%)" }}>
          © {new Date().getFullYear()} DocVault. All rights reserved.
        </p>
        <div className="flex items-center gap-6">
          {["Privacy", "Terms", "Contact"].map((item) => (
            <a key={item} href="#" className="text-sm hover:text-accent transition-colors" style={{ color: isDarkMode ? "hsl(220 12% 60%)" : "hsl(220 10% 45%)" }}>
              {item}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
