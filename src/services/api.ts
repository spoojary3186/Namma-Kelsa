// src/services/api.ts

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "http://10.72.19.117:3000/api";



// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE";

interface ApiError {
  status: number;
  message: string;
}

interface RequestOptions {
  method?: HttpMethod;
  body?: any;
  token?: string;
  headers?: HeadersInit;
  timeout?: number;
}



// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────

const DEFAULT_TIMEOUT = 15000;



// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function createTimeoutSignal(
  timeout: number
) {

  const controller =
    new AbortController();

  const timeoutId =
    setTimeout(() => {

      controller.abort();

    }, timeout);

  return {
    signal: controller.signal,
    clear: () =>
      clearTimeout(timeoutId)
  };
}



function buildHeaders(
  token?: string,
  extraHeaders?: HeadersInit
): HeadersInit {

  return {
    "Content-Type":
      "application/json",

    ...(token
      ? {
          Authorization:
            `Bearer ${token}`
        }
      : {}),

    ...(extraHeaders || {})
  };
}



function normalizeErrorMessage(
  status: number,
  rawMessage: string
): string {

  const message =
    rawMessage
      ?.replace(/[{}"]/g, "")
      ?.trim()
      ?.toLowerCase() || "";



  // AUTH

  if (
    message.includes(
      "incorrect password"
    )
  ) {

    return "Incorrect password";
  }



  if (
    message.includes(
      "invalid email"
    ) ||
    message.includes(
      "user not found"
    ) ||
    message.includes(
      "email not found"
    )
  ) {

    return "Invalid email or password";
  }



  if (
    message.includes(
      "not verified"
    )
  ) {

    return "Account not verified";
  }



  // RATE LIMIT

  if (status === 429) {

    return "Too many requests. Please try again later";
  }



  // UNAUTHORIZED

  if (status === 401) {

    return "Unauthorized access";
  }



  // FORBIDDEN

  if (status === 403) {

    return "Access denied";
  }



  // SERVER

  if (status >= 500) {

    return "Server unavailable. Please try again later";
  }



  // NETWORK

  if (status === 0) {

    return "Unable to connect to server";
  }



  return (
    rawMessage ||
    "Something went wrong"
  );
}



// ─────────────────────────────────────────────
// CORE REQUEST HANDLER
// ─────────────────────────────────────────────

async function request<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {

  const {
    method = "GET",
    body,
    token,
    headers,
    timeout = DEFAULT_TIMEOUT
  } = options;



  const {
    signal,
    clear
  } = createTimeoutSignal(timeout);



  try {

    const response =
      await fetch(
        `${API_BASE}${endpoint}`,
        {
          method,

          headers:
            buildHeaders(
              token,
              headers
            ),

          body:
            body !== undefined
              ? JSON.stringify(body)
              : undefined,

          signal
        }
      );



    clear();



    // PARSE RESPONSE

    let data: any = null;

    try {

      data =
        await response.json();

    } catch {

      data = null;
    }



    // HANDLE API ERRORS

    if (!response.ok) {

      const rawMessage =
        data?.error ||
        data?.message ||
        "Request failed";



      const error: ApiError = {

        status: response.status,

        message:
          normalizeErrorMessage(
            response.status,
            rawMessage
          )
      };



      throw error;
    }



    return data as T;

  } catch (error: any) {

    clear();



    // ABORT / TIMEOUT

    if (
      error?.name ===
      "AbortError"
    ) {

      throw {
        status: 408,
        message:
          "Request timed out. Please try again"
      };
    }



    // FETCH FAILED

    if (
      error instanceof TypeError
    ) {

      throw {
        status: 0,
        message:
          "Unable to connect to server"
      };
    }



    // ALREADY NORMALIZED

    if (
      typeof error?.status ===
      "number"
    ) {

      throw error;
    }



    // UNKNOWN

    throw {
      status: 500,
      message:
        "Unexpected error occurred"
    };
  }
}



// ─────────────────────────────────────────────
// API METHODS
// ─────────────────────────────────────────────

export const api = {

  get: <T>(
    endpoint: string,
    token?: string
  ) =>
    request<T>(endpoint, {
      method: "GET",
      token
    }),



  post: <T>(
    endpoint: string,
    body?: any,
    token?: string
  ) =>
    request<T>(endpoint, {
      method: "POST",
      body,
      token
    }),



  put: <T>(
    endpoint: string,
    body?: any,
    token?: string
  ) =>
    request<T>(endpoint, {
      method: "PUT",
      body,
      token
    }),



  patch: <T>(
    endpoint: string,
    body?: any,
    token?: string
  ) =>
    request<T>(endpoint, {
      method: "PATCH",
      body,
      token
    }),



  delete: <T>(
    endpoint: string,
    token?: string
  ) =>
    request<T>(endpoint, {
      method: "DELETE",
      token
    })
};