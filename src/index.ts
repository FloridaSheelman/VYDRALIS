interface Env {
  APP_NAME: string;
  APP_ENV: string;
  PUBLIC_SITE_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
}

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "vary": "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin && env.PUBLIC_SITE_URL) {
    try {
      if (new URL(origin).origin === new URL(env.PUBLIC_SITE_URL).origin) {
        headers.set("access-control-allow-origin", origin);
        headers.set("access-control-allow-methods", "GET, OPTIONS");
        headers.set("access-control-allow-headers", "authorization, content-type");
        headers.set("access-control-max-age", "86400");
      }
    } catch {
      // Invalid deployment configuration: do not emit permissive CORS headers.
    }
  }
  return headers;
}

function json(request: Request, env: Env, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(request, env),
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      const supabaseConfigured = Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY);
      return json(request, env, {
        status: "ok",
        service: env.APP_NAME || "VYDRALIS",
        environment: env.APP_ENV || "development",
        capabilities: {
          staticAssets: true,
          authenticationBackendConfigured: supabaseConfigured,
          brain: false,
        },
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      const authorization = request.headers.get("authorization");
      const token = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
      if (!token) {
        return json(request, env, { error: "Authentication required" }, 401);
      }
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(request, env, { error: "Supabase is not configured" }, 503);
      }

      try {
        const response = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
          },
        });
        if (response.status === 400 || response.status === 401) {
          return json(request, env, { error: "Invalid or expired session" }, 401);
        }
        if (response.status === 429) {
          return json(request, env, { error: "Authentication service is rate limited" }, 503);
        }
        if (!response.ok) {
          return json(request, env, { error: "Authentication service unavailable" }, 502);
        }
        const user = await response.json() as {
          id: string;
          email?: string;
          created_at?: string;
        };
        return json(request, env, {
          id: user.id,
          email: user.email ?? null,
          createdAt: user.created_at ?? null,
        });
      } catch {
        return json(request, env, { error: "Authentication service unavailable" }, 502);
      }
    }

    return json(request, env, { error: "Not found" }, 404);
  },
};
