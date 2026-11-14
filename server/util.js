export class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    console.error(req.method, req.originalUrl, err);
    res.status(500).json({ error: 'Server error' });
  });
