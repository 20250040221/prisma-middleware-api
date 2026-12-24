const { z } = require('zod');
const HttpError = require('../lib/errors');

const bookIdSchema = z.coerce.number().int().positive();

function validateBookIdParam(req, res, next) {
  const parsed = bookIdSchema.safeParse(req.params.id);
  if (!parsed.success) {
    return next(new HttpError(400, 'Book id must be a positive integer'));
  }
  req.bookId = parsed.data;
  return next();
}

module.exports = { validateBookIdParam };
