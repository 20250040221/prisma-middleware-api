const ROLES = Object.freeze({
  MEMBER: 'MEMBER',
  LIBRARIAN: 'LIBRARIAN',
  GUEST: 'GUEST',
});

const MAX_ACTIVE_LOANS = 3;

module.exports = { ROLES, MAX_ACTIVE_LOANS };
