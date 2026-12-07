export function sendNotFound(res, label) {
  return res.status(404).json({ message: `${label} not found.`, code: 'NOT_FOUND' });
}

export function sendServerError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong on the server.', code: 'SERVER_ERROR' });
}