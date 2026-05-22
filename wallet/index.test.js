
const Wallet = require('./index');
const { verifySignature } = require('../util');
const Blockchain = require('../blockchain');
const Transaction = require('./transaction');
const { STARTING_BALANCE } = require('../config');



describe('Wallet', () => {
  let wallet;

  beforeEach(() => {
    wallet = new Wallet();

  });

  it('has a `balance`', () => {
    expect(wallet).toHaveProperty('balance');
  });

  it('has a `publicKey`', () => {
    console.log(wallet.publicKey);

    expect(wallet).toHaveProperty('publicKey');
  });

  describe('signing data', () =>{
    const data = 'foobar';

    it('verifies a signature', () => {
      expect(
         verifySignature({
        publicKey: wallet.publicKey,
        data,
        signature: wallet.sign(data)
      })
    ).toBe(true);
     
    });

    it('does not verify an invalid signature', () => {
      expect(
        verifySignature({
          publicKey: wallet.publicKey,
          data,
          signature: new Wallet().sign(data)
        })
      ).toBe(false);
    });

    describe('createTransaction()', () => {
      it('throws an error if the amount exceeds the balance', () => {
        expect(() => wallet.createTransaction({ amount: 999999, recipient: 'foo-recipient' })).toThrow('Amount exceeds balance');
      });

      it('creates a transaction for valid amount', () => {
        const transaction = wallet.createTransaction({ amount: 50, recipient: 'foo-recipient' });
        expect(transaction).toBeDefined();
      });

      describe('and a chain is passed', () => {
        let originalCalculateBalance;
        let calculateBalanceMock;

        beforeEach(() => {
          originalCalculateBalance = Wallet.calculateBalance;
          calculateBalanceMock = jest.fn();
          Wallet.calculateBalance = calculateBalanceMock;
        });

        afterEach(() => {
          Wallet.calculateBalance = originalCalculateBalance;
        });

        it('calls `Wallet.calculateBalance`', () => {

          wallet.createTransaction({
            recipient: 'foo',
            amount: 50,
            chain: new Blockchain().chain
          });

          expect(calculateBalanceMock).toHaveBeenCalled();

          Wallet.calculateBalance = originalCalculateBalance;
        });
      });

      describe('calculating a balance', () => {
  let blockchain;

  beforeEach(() => {
    blockchain = new Blockchain();
  });

  describe('and there are no outputs for the wallet', () => {
    it('returns the `STARTING_BALANCE`', () => {
      expect(
        Wallet.calculateBalance({
          chain: blockchain.chain,
          address: wallet.publicKey
        })
      ).toEqual(STARTING_BALANCE);
    });
  });

  describe('and there are outputs for the wallet', () => {
    let transactionOne, transactionTwo;

    beforeEach(() => {
      transactionOne = new Wallet().createTransaction({
        recipient: wallet.publicKey,
        amount: 50,
      });

      transactionTwo = new Wallet().createTransaction({
        recipient: wallet.publicKey,
        amount: 100,
      });

      blockchain.addBlock({
        data: [transactionOne, transactionTwo]
      });
    });

    it('adds the sum of outputs to the `STARTING_BALANCE`', () => {
      expect(
        Wallet.calculateBalance({
          chain: blockchain.chain,
          address: wallet.publicKey
        })
      ).toEqual(
        STARTING_BALANCE +
        transactionOne.outputMap[wallet.publicKey] +
        transactionTwo.outputMap[wallet.publicKey]
      );
    });
  });

  describe('and the wallet has made a transaction', () => {
    let recentTransaction;

    beforeEach(() => {
      recentTransaction = wallet.createTransaction({
        recipient: 'foo-address',
        amount: 30,
      });

      blockchain.addBlock({
        data: [recentTransaction]
      });
    });

    it('returns the output amount of the recent transaction', () => {
      expect(
        Wallet.calculateBalance({
          chain: blockchain.chain,
          address: wallet.publicKey
        })
      ).toEqual(
        recentTransaction.outputMap[wallet.publicKey]
      );
    });

    describe('and there are outputs next to and after the recent transaction', () => {
      let sameBlockTransaction, nextBlockTransaction;

      beforeEach(() => {
        sameBlockTransaction = new Wallet().createTransaction({
          recipient: wallet.publicKey,
          amount: 60,
        });

        blockchain.addBlock({
          data: [recentTransaction, sameBlockTransaction]
        });

        nextBlockTransaction = new Wallet().createTransaction({
          recipient: wallet.publicKey,
          amount: 75,
        });

        blockchain.addBlock({
          data: [nextBlockTransaction]
        });
      });

      it('includes the output amounts in the returned balance', () => {
        expect(
          Wallet.calculateBalance({
            chain: blockchain.chain,
            address: wallet.publicKey
          })
        ).toEqual(
          recentTransaction.outputMap[wallet.publicKey] +
          sameBlockTransaction.outputMap[wallet.publicKey] +
          nextBlockTransaction.outputMap[wallet.publicKey]
        );
      });
    });
  });
});
    });
  });
});