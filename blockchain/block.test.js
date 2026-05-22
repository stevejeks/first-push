const hexToBinary = require('hex-to-binary');
const Block = require('./block');
const { cryptoHash } = require('../util');
const { GENESIS_DATA, MINE_RATE } = require('../config');


describe('Block', () => {
 const timestamp = 2000;
 const previousHash = 'foo-previous-hash';
 const hash = 'foo-hash';
 const data = 'foo-data';
 const nonce = 1;
 const difficulty = 1;
 const block = new Block({ timestamp, previousHash, hash, data, nonce, difficulty });
  it('has a timestamp, previousHash, hash, and data property', () => {
    expect(block).toMatchObject({
      timestamp: 2000,
      previousHash: 'foo-previous-hash',
      hash: 'foo-hash',
      data: 'foo-data'
    });
    expect(block.previousHash).toBe('foo-previous-hash');
    expect(block.hash).toBe('foo-hash');
    expect(block.data).toBe('foo-data');
    expect(block.nonce).toBe(1);
    expect(block.difficulty).toBe(1);
  });


  describe('genesis()', () => {
    const genesisBlock = Block.genesis();

    console.log(genesisBlock);

    it('returns a Block instance', () => {
      expect(genesisBlock instanceof Block).toBe(true);
    });
      it('retrurns the genesis data', () => {
        expect(genesisBlock).toEqual(GENESIS_DATA);
      });
  });
  describe('mineBlock()', () => {
    const lastBlock = Block.genesis();
    const data = 'mined data';
    const minedBlock = Block.mineBlock({ lastBlock, data });

    it('returns a Block instacnceof Block', () => {});
    expect(minedBlock instanceof Block).toBe(true);

    it('sets the `previousHash` to be the hash of the lastBlock ', () => {
      expect(minedBlock.previousHash).toBe(lastBlock.hash);
    });

    it('sets the `data` to be the data passed in', () => {
      expect(minedBlock.data).toBe(data);
    });

    it('sets a timestamp', () => {
      expect(minedBlock.timestamp).not.toEqual(undefined);
    });

    it('creates a SHA-256 hash based on the proper inputs', ()=> {
      expect(minedBlock.hash).toEqual(cryptoHash(
        minedBlock.timestamp,
        minedBlock.nonce,
        minedBlock.difficulty,
        lastBlock.hash,
        data
      )
     );

      });
      it('sets a `hash` that matches the difficulty criteria', () => {
        expect(hexToBinary(minedBlock.hash).substring(0, minedBlock.difficulty)).toEqual('0'.repeat(minedBlock.difficulty));
      });

      it('adjusts the difficulty', () => {
        const possibleResults = [lastBlock.difficulty+1, lastBlock.difficulty-1];

        expect(possibleResults.includes(minedBlock.difficulty)).toBe(true);
      });
  });

  describe('adjustDifficulty()', () => {
    it('raises the difficulty for a quickly mined block', () => {
      expect(Block.adjustDifficulty({
        originalBlock:block, timestamp: block.timestamp + MINE_RATE - 100
      })).toEqual(block.difficulty+1);
    });

    it('lowers the difficulty for a slowly mined block', () => {
      block.difficulty = 3;

      expect(Block.adjustDifficulty({
        originalBlock: block,
         timestamp: block.timestamp + MINE_RATE + 100
      })).toEqual(2);
    });
    
    it('has a lower limit of 1', () => {
      block.difficulty = -1;

      expect(Block.adjustDifficulty({ originalBlock: block })).toEqual(1);
    });
    });
  });
