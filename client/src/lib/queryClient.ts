import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  url: string,
  options?: {
    method?: string;
    body?: string;
    headers?: Record<string, string>;
  }
): Promise<any> {
  const defaultHeaders: Record<string, string> = options?.body ? { "Content-Type": "application/json" } : {};
  const headers: Record<string, string> = { ...defaultHeaders, ...options?.headers };

  const res = await fetch(url, {
    method: options?.method || "GET",
    headers,
    body: options?.body,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return await res.json();
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn = <T>(options: {
  on401: UnauthorizedBehavior;
}): QueryFunction<T | null> =>
  async ({ queryKey }): Promise<T | null> => {
    let url: string;
    if (Array.isArray(queryKey) && queryKey.length > 1) {
      // Handle complex query keys like ['/api/subjects', subjectId, 'documents']
      if (queryKey.length === 3 && queryKey[2] === 'documents') {
        url = `/api/subjects/${queryKey[1]}/documents`;
      } else if (queryKey.length === 2) {
        url = `${queryKey[0]}/${queryKey[1]}`;
      } else {
        url = queryKey[0] as string;
      }
    } else {
      url = queryKey[0] as string;
    }
    
    const res = await fetch(url, {
      credentials: "include",
    });

    if (options.on401 === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
