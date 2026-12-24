const prisma = require('../lib/prisma');
const HttpError = require('../lib/errors');
const { ROLES, MAX_ACTIVE_LOANS } = require('../lib/constants');

async function borrowBook(bookId, userId) {
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new HttpError(404, 'Book not found');
    }

    const existingLoan = await tx.loan.findFirst({
      where: { userId, bookId, returnedAt: null },
    });
    if (existingLoan) {
      throw new HttpError(409, 'You already have an unreturned loan for this book');
    }

    const activeLoanCount = await tx.loan.count({
      where: { userId, returnedAt: null },
    });
    if (activeLoanCount >= MAX_ACTIVE_LOANS) {
      throw new HttpError(
        409,
        `Loan limit reached: a member may have at most ${MAX_ACTIVE_LOANS} unreturned loans`
      );
    }

    const decremented = await tx.book.updateMany({
      where: { id: bookId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (decremented.count === 0) {
      throw new HttpError(409, 'Book is out of stock');
    }

    return tx.loan.create({
      data: { userId, bookId },
      include: { book: true },
    });
  });
}

async function returnBook(bookId, requester) {
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new HttpError(404, 'Book not found');
    }

    const loan = await tx.loan.findFirst({
      where: { bookId, returnedAt: null },
      orderBy: { borrowedAt: 'desc' },
    });
    if (!loan) {
      throw new HttpError(404, 'No active loan found for this book');
    }

    if (loan.userId !== requester.id && requester.role !== ROLES.LIBRARIAN) {
      throw new HttpError(
        403,
        'Only the member who borrowed this book or a LIBRARIAN may return it'
      );
    }

    const updated = await tx.loan.updateMany({
      where: { id: loan.id, returnedAt: null },
      data: { returnedAt: new Date() },
    });
    if (updated.count === 0) {
      throw new HttpError(409, 'Loan has already been returned');
    }

    await tx.book.update({
      where: { id: bookId },
      data: { stock: { increment: 1 } },
    });

    return tx.loan.findUnique({
      where: { id: loan.id },
      include: { book: true },
    });
  });
}

async function listBooks() {
  return prisma.book.findMany({ orderBy: { id: 'asc' } });
}

async function getBookById(bookId) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book) {
    throw new HttpError(404, 'Book not found');
  }
  return book;
}

module.exports = { borrowBook, returnBook, listBooks, getBookById };
