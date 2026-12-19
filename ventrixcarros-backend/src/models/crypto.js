const crypto = require("crypto");

function generatePayUHash({
  key,
  salt,
  txnid,
  amount,
  productinfo,
  firstname,
  email,
  udf1 = "",
  udf2 = "",
  udf3 = "",
  udf4 = "",
  udf5 = "",
}) {
  const hashString = [
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    "", // udf6
    "", // udf7
    "", // udf8
    "", // udf9
    "", // udf10
    salt,
  ].join("|");

  return crypto.createHash("sha512").update(hashString, "utf8").digest("hex");
}

module.exports = generatePayUHash;
