const crypto = require('crypto');

const cryptoHash = (...inputs) => {
  const hash = crypto.createHash('sha256');

  hash.update(
    inputs
      .map(input =>
        typeof input === 'object'
          ? JSON.stringify(input)
          : input
      )
      .sort()
      .join(' ')
  );

  return hash.digest('hex');
};

module.exports = cryptoHash;