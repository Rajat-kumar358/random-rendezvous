import { useState } from "react";
import { Link } from "react-router-dom";
import { Shield, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/services/api";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetUrl, setResetUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await forgotPassword(email);
      setSent(true);
      // Store reset URL for development display
      if (result.resetUrl) {
        setResetUrl(result.resetUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center gap-2.5 mb-10">
          <div className="w-8 h-8 rounded-lg bg-gold-gradient flex items-center justify-center">
            <Shield className="w-4 h-4 text-accent-foreground" />
          </div>
          <span className="text-lg font-display font-bold text-foreground">DocVault</span>
        </Link>

        {!sent ? (
          <>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">Reset password</h1>
            <p className="text-muted-foreground mb-8">
              Enter your email and we'll send you a reset link.
            </p>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {error && (
                <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button className="w-full" size="lg" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Reset Link"
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="w-14 h-14 rounded-full bg-vault-success/10 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-7 h-7 text-vault-success" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">Check your email</h1>
            <p className="text-muted-foreground mb-4">
              We've sent a reset link to <span className="font-medium text-foreground">{email}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Please check your inbox and click the link to reset your password.
            </p>
            
            {/* Development mode: Show reset link directly */}
            {resetUrl && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm font-medium text-yellow-800 mb-2">
                  ⚠️ Development Mode - Reset Link:
                </p>
                <a 
                  href={resetUrl} 
                  className="text-sm text-blue-600 hover:underline break-all"
                >
                  {resetUrl}
                </a>
              </div>
            )}
          </div>
        )}

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
