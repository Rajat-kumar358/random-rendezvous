import { Shield, FileText, Share2, Search, Lock, Zap } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const features = [
  {
    icon: Shield,
    title: "Military-Grade Security",
    description: "End-to-end encryption, private storage, and signed URLs keep your documents safe.",
  },
  {
    icon: Share2,
    title: "Smart Sharing",
    description: "Expiring links, PIN protection, one-time access, and real-time audit logs.",
  },
  {
    icon: Search,
    title: "Instant Search",
    description: "OCR-powered full-text search across all your documents, tags, and metadata.",
  },
  {
    icon: FileText,
    title: "Document Management",
    description: "Upload, organize, preview, and version-control all your important files.",
  },
  {
    icon: Lock,
    title: "Access Controls",
    description: "View-only or download permissions, watermarks, and max-open limits per link.",
  },
  {
    icon: Zap,
    title: "Emergency Pack",
    description: "Export selected documents as a ZIP for offline access or quick sharing.",
  },
];

const FeaturesSection = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="py-24 px-6" style={{ backgroundColor: isDark ? "hsl(222 47% 7%)" : "hsl(220 20% 97%)" }}>
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold tracking-widest uppercase text-accent mb-3" style={{ color: "hsl(38 92% 50%)" }}>
            Why DocVault
          </p>
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4" style={{ color: isDark ? "hsl(220 20% 95%)" : "hsl(222 47% 11%)" }}>
            Everything you need for document security
          </h2>
          <p className="text-lg" style={{ color: isDark ? "hsl(220 12% 60%)" : "hsl(220 10% 40%)" }}>
            Built from the ground up with security-first architecture and intuitive design.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <div
              key={feature.title}
              className="group p-6 rounded-xl border transition-all duration-300 hover:shadow-vault-lg animate-fade-in"
              style={{ 
                animationDelay: `${i * 100}ms`,
                backgroundColor: isDark ? "hsl(222 40% 11%)" : "hsl(0 0% 100%)",
                borderColor: isDark ? "hsl(222 30% 20%)" : "hsl(220 16% 90%)"
              }}
            >
              <div className="w-11 h-11 rounded-lg bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                <feature.icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-lg font-display font-semibold mb-2" style={{ color: isDark ? "hsl(220 20% 95%)" : "hsl(222 47% 11%)" }}>
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: isDark ? "hsl(220 12% 60%)" : "hsl(220 10% 45%)" }}>
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
