import axios from 'axios';

interface AbpErrorBody {
  error?: {
    code?: string | null;
    message?: string | null;
    details?: string | null;
    validationErrors?: { message: string; members: string[] }[] | null;
  };
}

export interface ApiError {
  status: number | null;
  code: string | null;
  /** Already localized by the server (Accept-Language), or null when there is nothing to show. */
  message: string | null;
  details: string | null;
  validation: string[];
}

/** Reads ABP's error envelope; any other failure (network, timeout) comes back with no message. */
export const toApiError = (error: unknown): ApiError => {
  if (!axios.isAxiosError<AbpErrorBody>(error)) {
    return { status: null, code: null, message: null, details: null, validation: [] };
  }
  const body = error.response?.data?.error;
  return {
    status: error.response?.status ?? null,
    code: body?.code ?? null,
    message: body?.message ?? null,
    details: body?.details ?? null,
    validation: body?.validationErrors?.map((v) => v.message) ?? [],
  };
};

export const isNotFound = (error: unknown) => toApiError(error).status === 404;
