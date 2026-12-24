const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const prisma = require('../src/lib/prisma');
const { ROLES } = require('../src/lib/constants');

const app = createApp();

function token(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

describe('POST /api/books/:id/return', () => {
  let borrower;
  let otherMember;
  let librarian;
  let book;
  let borrowerToken;
  let otherMemberToken;
  let librarianToken;

  beforeEach(async () => {
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();

    [borrower, otherMember, librarian] = await Promise.all([
      prisma.user.create({ data: { email: 'borrower@test.local', name: 'Borrower', passwordHash: 'hash', role: ROLES.MEMBER } }),
      prisma.user.create({ data: { email: 'other@test.local', name: 'Other', passwordHash: 'hash', role: ROLES.MEMBER } }),
      prisma.user.create({ data: { email: 'librarian@test.local', name: 'Librarian', passwordHash: 'hash', role: ROLES.LIBRARIAN } }),
    ]);
    borrowerToken = token(borrower);
    otherMemberToken = token(otherMember);
    librarianToken = token(librarian);
    book = await prisma.book.create({
      data: { title: 'Return Test', author: 'Author', isbn: 'RETURN-1', stock: 1 },
    });
  });

  afterAll(async () => {
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('allows the owner to return the loan and increments stock', async () => {
    await request(app)
      .post(`/api/books/${book.id}/borrow`)
      .set('Authorization', `Bearer ${borrowerToken}`);

    const res = await request(app)
      .post(`/api/books/${book.id}/return`)
      .set('Authorization', `Bearer ${borrowerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.returnedAt).not.toBeNull();
    expect((await prisma.book.findUnique({ where: { id: book.id } })).stock).toBe(1);
  });

  it('allows a LIBRARIAN to return another member loan', async () => {
    await request(app)
      .post(`/api/books/${book.id}/borrow`)
      .set('Authorization', `Bearer ${borrowerToken}`);

    const res = await request(app)
      .post(`/api/books/${book.id}/return`)
      .set('Authorization', `Bearer ${librarianToken}`);

    expect(res.status).toBe(200);
  });

  it('403: another member cannot return someone else loan', async () => {
    await request(app)
      .post(`/api/books/${book.id}/borrow`)
      .set('Authorization', `Bearer ${borrowerToken}`);

    const res = await request(app)
      .post(`/api/books/${book.id}/return`)
      .set('Authorization', `Bearer ${otherMemberToken}`);

    expect(res.status).toBe(403);
  });
});
