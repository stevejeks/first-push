const Blockchain = require('./index');
const Block = require('./block');
const { cryptoHash } = require('../util');
const Transaction = require('../wallet/transaction');
const Wallet = require('../wallet');


describe('Blockchain', () => {
  let blockchain; 
  let newChain; 
  let originalChain;
  let errorMock;
  let logMock;


  beforeEach(() => {
      blockchain = new Blockchain();
      newChain = new Blockchain();
      newChain.addBlock({ data: 'Bears' });
      newChain.addBlock({ data: 'Beets' });
      newChain.addBlock({ data: 'Battlestar Galactica' });  

      errorMock = jest.spyOn(global.console, 'error').mockImplementation(() => {});
      logMock = jest.spyOn(global.console, 'log').mockImplementation(() => {});

      originalChain = [...blockchain.chain];
  });
  
  afterEach(() => {
    errorMock.mockRestore();
    logMock.mockRestore();
  });
      

  it('contains a `chain` Array instance', () => {
    expect(blockchain.chain instanceof Array).toBe(true);
  });
  
  it('starts with a genesis block', () => {
    expect(blockchain.chain[0]).toEqual(Block.genesis());
  });


  it('adds a new block to the chain', () => {
    const newData = 'foo-bar';
    blockchain.addBlock({ data: newData });

    expect(blockchain.chain[blockchain.chain.length -1]).toEqual(expect.objectContaining({ data: newData }));
  });

  describe('isValidChain()', () => {
    describe('when the chain does not start with a genesis block', () => {
      it('returns false', () => {
        blockchain.chain[0] = {data: 'fake-genesis'};

        expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
      });
    });
    describe('when the chain starts with a genesis block and has multiple blocks', () => {
      beforeEach(() => {
        blockchain.addBlock({ data: 'Bears' });
        blockchain.addBlock({ data: 'Beets' });
        blockchain.addBlock({ data: 'Battlestar Galactica'});

      });
      describe('and a previousHash reference has changed', () => {
        it('returns false', () => {
            blockchain.chain[2].data = 'broken-previousHash';

            expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);

        });
      });

      describe('and the chain contains a block with an invalid field', () => {
        it('returns false', () => {

        blockchain.chain[2].data = 'broken-data';

        expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
        });
      });

      describe('and a chain contains a block with a jumped difficulty', () => {
        it('returns false', () => {
          const lastBlock = blockchain.chain[blockchain.chain.length-1]; 
          const previousHash = lastBlock.hash;
          const timestamp = Date.now();
          const nonce = 0;
          const data = [];
          const difficulty = lastBlock.difficulty - 3;
          const hash = cryptoHash(timestamp, nonce, difficulty, previousHash, data);
          
          const badBlock = new Block({
            timestamp, previousHash, hash, nonce, difficulty, data
          });

          blockchain.chain.push(badBlock);

          expect(Blockchain.isValidChain(blockchain.chain)).toBe(false);
        });
      });

      describe('and the chain does not contain any invalid blocks', () => {
        it('returns true', () => {
          
          expect(Blockchain.isValidChain(blockchain.chain)).toBe(true);
          expect(errorMock).not.toHaveBeenCalled();
      });
    });
  });
  
  describe('replaceChain()', () => {

    

   describe('when the new chain is not longer', () => {
      beforeEach(() => {

        newChain.chain[0] = { data: 'fake-genesis' };

        blockchain.replaceChain(newChain.chain);
      });

      it('does not replace the chain', () => {
     
        expect(blockchain.chain).toEqual(originalChain);
      });

      it('logs an error', () => {
        expect(errorMock).toHaveBeenCalled();
      });

    });
  });

  describe('when the new chain is longer', () => {
    beforeEach(() => {
      newChain.addBlock({ data: 'Bears' });
      newChain.addBlock({ data: 'Beets' });
      newChain.addBlock({ data: 'Battlestar Galactica' });
    });

    describe('and the chain is invalid', () => {
      beforeEach(() => {
        newChain.chain[2].hash = 'some-fake-hash';

        blockchain.replaceChain(newChain.chain);
      });

      it('does not replace the chain', () => {
        
        expect(blockchain.chain).toEqual(originalChain);
      });

      it('logs an error', () => {
        expect(errorMock).toHaveBeenCalled();
      });

    });

    describe('and the chain is valid', () => {
        beforeEach(() => {
          blockchain.replaceChain(newChain.chain);
        });
      it('replaces the chain', () => {

        expect(blockchain.chain).toEqual(newChain.chain);
      });

      it('logs about the chain replacement', () => {
        blockchain.replaceChain(newChain.chain);
        expect(logMock).toHaveBeenCalled();
      });

    });
  });

  describe('and the the `validateTransactions` flag is true', () => {
    it('calls validTransactionData()', () => {
      const validTransactionDataMock = jest.fn();

      blockchain.validTransactionData = validTransactionDataMock;

      newChain.addBlock({ data: 'foo' });
      blockchain.replaceChain(newChain.chain, true);

      expect(validTransactionDataMock).toHaveBeenCalled();
    });
  });
  
describe('validTransactionData()', () => {
  let transaction, rewardTransaction, wallet;

  beforeEach(() => {
    wallet = new Wallet();

    transaction = wallet.createTransaction({
      recipient: 'foo',
      amount: 50
    });

    rewardTransaction = Transaction.rewardTransaction({
      minerWallet: wallet
    });
  });

  describe('when the transaction data is valid', () => {
    it('returns true', () => {
      newChain.addBlock({
        data: [transaction, rewardTransaction]
      });

      expect(
        Blockchain.validTransactionData({
          chain: newChain.chain
        })
      ).toBe(true);
      expect(errorMock).not.toHaveBeenCalled();
    });
  });

  describe('when the transaction data has multiple rewards', () => {
    it('returns false and logs an error', () => {
      newChain.addBlock({
        data: [transaction, rewardTransaction, rewardTransaction]
      });

      expect(
        Blockchain.validTransactionData({
          chain: newChain.chain
        })
      ).toBe(false);
    });
  });

  describe('when the transaction data has at least one malformed outMap', () => {

    describe('and the transaction is not a reward transaction', () => {
      it('returns false', () => {
        transaction.outputMap[wallet.publicKey] = 999999;

        newChain.addBlock({
          data: [transaction, rewardTransaction]
        });

        expect(
          Blockchain.validTransactionData({
            chain: newChain.chain
          })
        ).toBe(false);
      });
    });

    describe('and the transaction is a reward transaction', () => {
      it('returns false', () => {
        rewardTransaction.outputMap[wallet.publicKey] = 999999;

        newChain.addBlock({
          data: [transaction, rewardTransaction]
        });

        expect(
          Blockchain.validTransactionData({
            chain: newChain.chain
          })
        ).toBe(false);
      });
    });

  });

  describe('and the transaction data has at least one malformed input', () => {
  it('returns false', () => {

    transaction.input.amount = 999999;

    transaction.input.signature = new Wallet().sign(transaction.outputMap);

    newChain.addBlock({
      data: [transaction, rewardTransaction]
    });

    expect(
      Blockchain.validTransactionData({
        chain: newChain.chain
      })
    ).toBe(false);
  });
});

  describe('and the block has multiple identical transactions', () => {
    it('returns false', () => {
      newChain.addBlock({
        data: [transaction, transaction, rewardTransaction]
      });

      expect(
        Blockchain.validTransactionData({
          chain: newChain.chain
        })
      ).toBe(false);
    });
  });
});
});
});