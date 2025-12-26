/**
 * API Response Types
 * Unified response structure for all API endpoints
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: unknown;
}

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  data?: T;
  message?: string;
}

/**
 * Helper function to create error response
 */
export function createErrorResponse(
  error: string,
  status: number = 400,
  details?: any
): Response {
  return Response.json(
    {
      success: false,
      error,
      ...(details && { details }),
    },
    { status }
  );
}

/**
 * Helper function to create success response
 */
export function createSuccessResponse<T>(
  data?: T,
  message?: string,
  status: number = 200
): Response {
  return Response.json(
    {
      success: true,
      ...(data && { data }),
      ...(message && { message }),
    },
    { status }
  );
}




