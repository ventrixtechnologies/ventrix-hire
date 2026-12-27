// A company whose users have all been deleted (for example from the admin panel)
// should not block someone signing up again with the same email.
const User = require("../models/User");

// True when no user belongs to the company any more.
async function isOrphanCompany(company, transaction) {
  if (!company) return false;
  const users = await User.count({ where: { company_id: company.id }, transaction });
  return users === 0;
}

module.exports = { isOrphanCompany };
