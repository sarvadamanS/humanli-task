export class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
  static badRequest = (m = 'Bad request') => new ApiError(400, m);
  static unauthorized = (m = 'Authentication required') => new ApiError(401, m);
  static forbidden = (m = 'You do not have permission to do this') => new ApiError(403, m);
  static notFound = (m = 'Resource not found') => new ApiError(404, m);
  static conflict = (m = 'Conflict') => new ApiError(409, m);
}
