import { config } from "../../config/index.js";

interface AuthResult {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
  pendingConfirmation?: boolean;
  message?: string;
}

class AuthService {
  private get isSupabaseConfigured() {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }

  private assertSupabaseConfigured() {
    if (!this.isSupabaseConfigured) {
      throw new Error("Supabase auth is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.");
    }
  }

  async signup(name: string, email: string, password: string): Promise<AuthResult> {
    this.assertSupabaseConfigured();

    const response = await fetch(`${config.supabaseUrl}/auth/v1/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${config.supabaseAnonKey}`
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        data: { name: name.trim() }
      })
    });

    const data = (await response.json()) as {
      user?: { id?: string; email?: string; user_metadata?: { name?: string } };
      session?: { access_token?: string };
      error_description?: string;
      msg?: string;
    };

    if (!response.ok) {
      throw new Error(data.error_description || data.msg || "Supabase signup failed");
    }

    // Supabase may return a non-actionable/obfuscated user for existing accounts
    // when email confirmation protections are enabled.
    if (!data.user?.id || !data.user.email) {
      return {
        token: "",
        user: {
          id: "pending",
          email: email.trim().toLowerCase(),
          name: name.trim()
        },
        pendingConfirmation: true,
        message: "Signup submitted. Check your email for confirmation before logging in."
      };
    }

    return {
      token: data.session?.access_token || "",
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || name.trim()
      },
      pendingConfirmation: !data.session?.access_token,
      message: !data.session?.access_token
        ? "Account created. Check your email for confirmation before logging in."
        : undefined
    };
  }

  async login(email: string, password: string): Promise<AuthResult> {
    this.assertSupabaseConfigured();

    const response = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${config.supabaseAnonKey}`
      },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password })
    });

    const data = (await response.json()) as {
      access_token?: string;
      user?: { id?: string; email?: string; user_metadata?: { name?: string } };
      error_description?: string;
      msg?: string;
    };

    if (!response.ok || !data.access_token || !data.user?.id || !data.user.email) {
      throw new Error(data.error_description || data.msg || "Supabase login failed");
    }

    return {
      token: data.access_token,
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || ""
      }
    };
  }
}

export const authService = new AuthService();
