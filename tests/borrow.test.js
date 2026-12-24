const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const prisma = require('../src/lib/prisma');
const { ROLES } = require('../src/lib/constants');

const app = createApp();

function makeToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

describe('POST /api/books/:id/borrow', () => {
  let member;
  let guest;
  let memberToken;
  let guestToken;
  let books;

  beforeEach(async () => {
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();

    member = await prisma.user.create({
      data: {
        email: 'member@test.local',
        name: 'Member',
        passwordHash: 'hash',
        role: ROLES.MEMBER,
      },
    });
    guest = await prisma.user.create({
      data: {
        email: 'guest@test.local',
        name: 'Guest',
        passwordHash: 'hash',
        role: ROLES.GUEST,
      },
    });
    memberToken = makeToken(member);
    guestToken = makeToken(guest);

    books = await Promise.all([
      prisma.book.create({ data: { title: 'Book 1', author: 'Author 1', isbn: 'ISBN-1', stock: 2 } }),
      prisma.book.create({ data: { title: 'Book 2', author: 'Author 2', isbn: 'ISBN-2', stock: 2 } }),
      prisma.book.create({ data: { title: 'Book 3', author: 'Author 3', isbn: 'ISBN-3', stock: 2 } }),
      prisma.book.create({ data: { title: 'Book 4', author: 'Author 4', isbn: 'ISBN-4', stock: 2 } }),
      prisma.book.create({ data: { title: 'Out of Stock', author: 'Author 5', isbn: 'ISBN-5', stock: 0 } }),
    ]);
  });

  afterAll(async () => {
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('201: borrows an available book with fewer than 3 active loans', async () => {
    const res = await request(app)
      .post(`/api/books/${books[0].id}/borrow`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(member.id);
    expect(res.body.bookId).toBe(books[0].id);
    expect(res.body.book.stock).toBe(1);
  });

  it('401: rejects missing and invalid authentication', async () => {
    const missing = await request(app).post(`/api/books/${books[0].id}/borrow`);
    const invalid = await request(app)
      .post(`/api/books/${books[0].id}/borrow`)
      .set('Authorization', 'Bearer invalid-token');

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
  });

  it('403: rejects an authenticated role not allowed to borrow', async () => {
    const res = await request(app)
      .post(`/api/books/${books[0].id}/borrow`)
      .set('Authorization', `Bearer ${guestToken}`);

    expect(res.status).toBe(403);
  });

  it('404: returns not found for an unknown book', async () => {
    const res = await request(app)
      .post('/api/books/999999/borrow')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(404);
  });

  it('409: rejects a member with 3 unreturned loans', async () => {
    for (let i = 0; i < 3; i += 1) {
      const borrowed = await request(app)
        .post(`/api/books/${books[i].id}/borrow`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(borrowed.status).toBe(201);
    }

    const res = await request(app)
      .post(`/api/books/${books[3].id}/borrow`)
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/limit/i);
  });
});
