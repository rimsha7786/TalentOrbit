// An error we throw on purpose. The error handler turns it into a JSON response
// with the given HTTP status, e.g. throw new AppError(404, "Job not found").
export class AppError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
