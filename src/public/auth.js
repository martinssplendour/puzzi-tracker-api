let supabaseClient = null;
let supabaseAuthReady = false;

async function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const cfgResp = await fetch("/api/public/supabase");
  if (!cfgResp.ok) {
    throw new Error("Supabase public config is unavailable");
  }
  const cfg = await cfgResp.json();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    throw new Error("Supabase public config is incomplete");
  }

  const mod = await import("https://esm.sh/@supabase/supabase-js@2");
  const createClient = mod.createClient;
  supabaseClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  return supabaseClient;
}

async function ensureAuthenticatedUser() {
  const client = await getSupabaseClient();
  const result = await client.auth.getUser();
  const user = result?.data?.user;

  if (!user?.id) {
    window.location.href = "login.html";
    throw new Error("User is not authenticated");
  }

  if (!supabaseAuthReady) {
    client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        window.location.href = "login.html";
      }
    });
    supabaseAuthReady = true;
  }

  return user;
}

async function getAccessTokenOrRedirect() {
  const client = await getSupabaseClient();
  const sessionRes = await client.auth.getSession();
  const token = sessionRes?.data?.session?.access_token;

  if (!token) {
    window.location.href = "login.html";
    throw new Error("Missing auth session");
  }

  return token;
}

function setupAuthPage() {
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");

  if (!signupForm && !loginForm) return;

  getSupabaseClient().catch(() => {});

  if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const errorEl = document.getElementById("error");
      errorEl.textContent = "";
      errorEl.style.color = "#9b3728";

      try {
        const client = await getSupabaseClient();
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { data: { name } }
        });

        if (error) throw error;

        if (!data.session) {
          errorEl.style.color = "#2e7b75";
          errorEl.textContent = "Account created. Check your email to confirm, then log in.";
          setTimeout(() => {
            window.location.href = "login.html";
          }, 1800);
          return;
        }

        window.location.href = "dashboard.html";
      } catch (error) {
        errorEl.textContent = error?.message || "Signup failed";
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const errorEl = document.getElementById("error");
      errorEl.textContent = "";
      errorEl.style.color = "#9b3728";

      try {
        const client = await getSupabaseClient();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;

        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;

        window.location.href = "dashboard.html";
      } catch (error) {
        errorEl.textContent = error?.message || "Login failed";
      }
    });
  }
}

setupAuthPage();
