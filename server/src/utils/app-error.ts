// 统一业务错误：携带 HTTP 状态码，由 error middleware 统一转换为响应
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
  }
}
