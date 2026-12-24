const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth');
const { validateBookIdParam } = require('../middlewares/validate');
const { ROLES } = require('../lib/constants');
const bookService = require('../services/bookService');

const router = express.Router();

const loanActionChain = [
  authenticate,
  authorize(ROLES.MEMBER, ROLES.LIBRARIAN),
  validateBookIdParam,
];

router.get('/', async (req, res, next) => {
  try {
    return res.status(200).json(await bookService.listBooks());
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', validateBookIdParam, async (req, res, next) => {
  try {
    return res.status(200).json(await bookService.getBookById(req.bookId));
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/borrow', loanActionChain, async (req, res, next) => {
  try {
    const loan = await bookService.borrowBook(req.bookId, req.user.id);
    return res.status(201).json(loan);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/return', loanActionChain, async (req, res, next) => {
  try {
    const loan = await bookService.returnBook(req.bookId, req.user);
    return res.status(200).json(loan);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
