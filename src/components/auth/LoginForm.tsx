import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  authApi,
  profilesApi,
  setAuthToken,
  clearAuthToken,
} from "@/integrations/mongodb/client";
import { toast } from "sonner";
import { Mail, Lock, LogIn, Loader2 } from "lucide-react";
import InputField from "./InputField";

interface LoginFormProps {
  onSwitchToRegister?: () => void;
}


const LoginForm = ({ onSwitchToRegister }: LoginFormProps) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );

  const validate = () => {
    const errs: typeof errors = {};
    if (!email.trim()) errs.email = "Email is required";
    if (!password) errs.password = "Password is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      // Avoid carrying an old/invalid token into a new login attempt.
      clearAuthToken();

      // Login using MongoDB API
      const result = await authApi.login(email.trim(), password);

      // Store the token
      setAuthToken(result.token);

      // Fetch profile to check account status
      const profile = await profilesApi.get();
      const profileData = profile as {
        account_status?: string;
        role?: string;
      } | null;

      const status = profileData?.account_status;

      if (status === "pending") {
        setAuthToken(null);
        toast.error(
          "Your account is still under review. Please wait for admin approval.",
        );
        return;
      }

      if (status === "declined") {
        setAuthToken(null);
        toast.error(
          "Your account request was declined. Check your email for details.",
        );
        return;
      }

      // Approved — navigate to role dashboard
      const role = profileData?.role || "vendor";
      navigate(`/dashboard/${role}`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(
        error?.message || "Invalid email or password. Please try again.",
      );
      console.error("[LoginForm] handleLogin error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
        Welcome Back
      </h1>
      <p className="text-muted-foreground text-sm mb-8">
        Login to your account
      </p>

      <form onSubmit={handleLogin} className="space-y-4">
        <InputField
          type="email"
          label="Email"
          placeholder="your@email.com"
          value={email}
          onChange={(v) => {
            setEmail(v);
            setErrors((e) => ({ ...e, email: undefined }));
          }}
          icon={Mail}
          error={errors.email}
        />
        <InputField
          type="password"
          label="Password"
          placeholder="••••••••"
          value={password}
          onChange={(v) => {
            setPassword(v);
            setErrors((e) => ({ ...e, password: undefined }));
          }}
          icon={Lock}
          error={errors.password}
        />

        <div className="flex justify-end">
          <button
            type="button"
            className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-gradient-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none shadow-md"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="px-3 bg-card text-muted-foreground">
            or continue with
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="flex items-center justify-center gap-2 h-11 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-medium text-foreground"
          onClick={() => toast.info("Google sign-in coming soon")}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Google
        </button>
        <button
          type="button"
          className="flex items-center justify-center gap-2 h-11 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-sm font-medium text-foreground"
          onClick={() => toast.info("Facebook sign-in coming soon")}
        >
          <svg className="h-4 w-4" fill="#1877F2" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Facebook
        </button>
      </div>

      <p className="text-center text-sm text-muted-foreground mt-8">
        Don't have an account?{" "}
        <button
          onClick={onSwitchToRegister}
          className="text-primary font-semibold hover:underline"
        >
          Sign up
        </button>
      </p>
    </div>
  );
};

export default LoginForm;
