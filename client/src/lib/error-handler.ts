import { toast } from "@/hooks/use-toast";

interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

interface ErrorConfig {
  title?: string;
  fallbackMessage?: string;
  showToast?: boolean;
}

const ERROR_MESSAGES: Record<string, { title: string; message: string }> = {
  NOT_FOUND: {
    title: "Not Found",
    message: "The requested resource could not be found.",
  },
  VALIDATION_ERROR: {
    title: "Validation Error",
    message: "Please check your input and try again.",
  },
  UNAUTHORIZED: {
    title: "Session Expired",
    message: "Please log in again to continue.",
  },
  FORBIDDEN: {
    title: "Access Denied",
    message: "You don't have permission to perform this action.",
  },
  RATE_LIMIT_EXCEEDED: {
    title: "Too Many Requests",
    message: "Please wait a moment before trying again.",
  },
  CONFLICT: {
    title: "Conflict",
    message: "This action conflicts with existing data.",
  },
  INTERNAL_ERROR: {
    title: "Something Went Wrong",
    message: "An unexpected error occurred. Please try again.",
  },
};

function parseApiError(error: unknown): { code: string; message: string; statusCode?: number } {
  if (error instanceof Error) {
    const match = error.message.match(/^(\d+):\s*([\s\S]+)/);
    if (match) {
      const statusCode = parseInt(match[1], 10);
      const body = match[2].trim();
      
      try {
        const parsed = JSON.parse(body);
        
        if (parsed.error && typeof parsed.error === "object") {
          return {
            code: parsed.error.code || getCodeFromStatus(statusCode),
            message: parsed.error.message || body,
            statusCode,
          };
        }
        
        if (parsed.message && typeof parsed.message === "string") {
          return {
            code: getCodeFromStatus(statusCode),
            message: parsed.message,
            statusCode,
          };
        }
      } catch {
        return { 
          code: getCodeFromStatus(statusCode), 
          message: body || error.message,
          statusCode,
        };
      }
    }
    return { code: "INTERNAL_ERROR", message: error.message };
  }

  if (typeof error === "string") {
    return { code: "INTERNAL_ERROR", message: error };
  }

  return { code: "INTERNAL_ERROR", message: "An unexpected error occurred" };
}

function getCodeFromStatus(status: number): string {
  switch (status) {
    case 400: return "VALIDATION_ERROR";
    case 401: return "UNAUTHORIZED";
    case 403: return "FORBIDDEN";
    case 404: return "NOT_FOUND";
    case 409: return "CONFLICT";
    case 429: return "RATE_LIMIT_EXCEEDED";
    default: return "INTERNAL_ERROR";
  }
}

export function handleApiError(error: unknown, config: ErrorConfig = {}): void {
  const { title: customTitle, fallbackMessage, showToast = true } = config;

  const { code, message } = parseApiError(error);
  const defaultMessages = ERROR_MESSAGES[code] || ERROR_MESSAGES.INTERNAL_ERROR;

  const title = customTitle || defaultMessages.title;
  const description = message || fallbackMessage || defaultMessages.message;

  if (showToast) {
    toast({
      title,
      description,
      variant: "destructive",
    });
  }
}

export function showSuccessToast(title: string, description?: string): void {
  toast({
    title,
    description,
  });
}

export function showErrorToast(title: string, description?: string): void {
  toast({
    title,
    description,
    variant: "destructive",
  });
}

export function createMutationErrorHandler(title: string) {
  return (error: Error) => {
    handleApiError(error, { title });
  };
}

export function createMutationSuccessHandler(
  title: string,
  description?: string | ((data: unknown) => string)
) {
  return (data: unknown) => {
    const desc = typeof description === "function" ? description(data) : description;
    showSuccessToast(title, desc);
  };
}
