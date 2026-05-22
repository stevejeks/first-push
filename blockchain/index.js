const Block = require('./block');
const Transaction = require('../wallet/transaction');
const { cryptoHash } = require('../util');
const { REWARD_INPUT, MINING_REWARD} = require ('../config');
const Wallet = require ('../wallet');


class Blockchain {
  constructor() {
    this.chain = [Block.genesis()];
  }

  addBlock({ data }) {
    const newBlock = Block.mineBlock({
      lastBlock: this.chain[this.chain.length -1],
      data
    });

    this.chain.push(newBlock);
  }

  replaceChain(chain, validateTransactions, onSuccess) {
  if (chain.length <= this.chain.length){
    console.error('The incoming chain must be longer');
    return;
  }

  if (!Blockchain.isValidChain(chain)) {
    console.error('The incoming chain is invalid');
    return;
  }

  if (
    validateTransactions &&
    !this.validTransactionData({ chain })
  ) {
    console.error('The incoming chain has invalid transaction data');
    return;
  }

  if (onSuccess) onSuccess();

  console.log('Replacing chain with', chain);

  this.chain = chain;
 } 
 static validTransactionData({ chain }) {
  for (let i = 1; i < chain.length; i++) {
    const block = chain[i];

    let rewardTransactionCount = 0;
    const transactionSet = new Set();

    for (let transaction of block.data) {

      if (
     !transaction ||
     typeof transaction !== 'object' ||
     !transaction.input ||
     !transaction.input.address
     ) {
     continue;
     }

      if (transaction.input.address === REWARD_INPUT.address) {
        rewardTransactionCount += 1;

        if (rewardTransactionCount > 1) {
          console.error('Miner rewards exceed limit');
          return false;
        }

        if (
          Object.values(transaction.outputMap)[0] !== MINING_REWARD
        ) {
          console.error('Invalid mining reward');
          return false;
        }

      } else {
        if (!Transaction.validTransaction(transaction)) {
          console.error('Invalid transaction');
          return false;
        }

        const trueBalance = Wallet.calculateBalance({
          chain: chain.slice(0, i),
          address: transaction.input.address
        });

        if (transaction.input.amount !== trueBalance) {
          console.error('Invalid input amount');
          return false;
        }

        if (transactionSet.has(transaction)) {
          console.error('An identical transaction appears more than once in the block');
          return false;
        } else {
          transactionSet.add(transaction);
        }
      }
    }
  }

  return true;
}


  static isValidChain(chain) {
    if (JSON.stringify(chain[0]) !== JSON.stringify(Block.genesis())) {
      return false;
    }

    for (let i = 1; i < chain.length; i++) {
      const  { timestamp, previousHash, hash, nonce, difficulty, data } = chain[i];
      const actualPreviousHash = chain[i - 1].hash;
      const lastDifficulty = chain[i-1].difficulty;

      const validatedHash = cryptoHash(timestamp, previousHash, data, nonce, difficulty);
      if (hash !== validatedHash || previousHash !== actualPreviousHash) {
        return false;
      }

      if (Math.abs(lastDifficulty - difficulty) > 1) return false;
    }

    return true;
  }
}

module.exports = Blockchain;