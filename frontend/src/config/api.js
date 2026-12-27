const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();

// Strip trailing slash so `${API_BASE_URL}/api/...` never creates double slashes
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export function buildApiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

/**
 * Wrapper around fetch() that resolves API_BASE_URL and returns parsed JSON
 * with clear, user-friendly error messages.
 */
export async function apiRequest(path, options = {}) {
  let response;

  try {
    response = await fetch(buildApiUrl(path), options);
  } catch {
    throw new Error(
      "Cannot connect to the server. Please check that the QuickBill backend is running and try again."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? "The server returned an invalid response. Please try again."
        : "Server error. Please check the backend and try again."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}.`
    );
  }

  return data;
}
