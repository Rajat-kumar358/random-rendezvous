import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const HeroSection = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-hero-gradient">
      {/* Subtle grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(0 0% 100%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 100%) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/8 blur-[120px]" />

      <div className="relative z-10 max-w-4xl mx-auto text-center px-6 py-20">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/20 bg-accent/5 mb-8 animate-fade-in">
          <Shield className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-accent">
            Enterprise-grade security for everyone
          </span>
        </div>

        <h1
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold tracking-tight mb-6 animate-fade-in"
          style={{ animationDelay: "100ms", color: isDark ? "hsl(45 100% 96%)" : "hsl(222 47% 11%)" }}
        >
          Your documents,{" "}
          <span className="text-gradient-gold">secured & shared</span>{" "}
          with confidence
        </h1>

        <p
          className="text-lg md:text-xl max-w-2xl mx-auto mb-10 animate-fade-in"
          style={{ animationDelay: "200ms", color: isDark ? "hsl(220 20% 70%)" : "hsl(220 10% 40%)" }}
        >
          Store, organize, and share important documents with expiring links,
          PIN protection, audit trails, and military-grade encryption.
        </p>

        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in"
          style={{ animationDelay: "300ms" }}
        >
          <Link to="/signup">
            <Button variant="hero" size="lg" className="text-base px-8 h-12">
              Get Started Free
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="hero-outline" size="lg" className="text-base px-8 h-12">
              Sign In
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div
          className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto animate-fade-in"
          style={{ animationDelay: "400ms" }}
        >
          {[
            { value: "256-bit", label: "Encryption" },
            { value: "99.9%", label: "Uptime" },
            { value: "< 1s", label: "Share Links" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl font-display font-bold text-gradient-gold">
                {stat.value}
              </p>
              <p className="text-sm mt-1" style={{ color: isDark ? "hsl(220 12% 55%)" : "hsl(220 10% 45%)" }}>
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
