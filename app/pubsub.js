const { createClient } = require('redis');

const CHANNELS = {
  TEST: 'TEST',
  BLOCKCHAIN: 'BLOCKCHAIN',
  TRANSACTION: 'TRANSACTION',
  CLEAR_TRANSACTIONS: 'CLEAR_TRANSACTIONS'
};

class PubSub {
  constructor({ blockchain, transactionPool }) {
    this.blockchain = blockchain;
    this.transactionPool = transactionPool;

    this.publisher = createClient();
    this.subscriber = createClient();

    this.connect();
  }

  async connect() {
    try {
      this.publisher.on('error', (err) =>
        console.error('Publisher Error:', err)
      );

      this.subscriber.on('error', (err) =>
        console.error('Subscriber Error:', err)
      );

      await this.publisher.connect();
      await this.subscriber.connect();

      console.log('✅ Redis Connected');

      await this.subscribeToChannels();
    } catch (error) {
      console.error('Redis Connection Failed:', error);
    }
  }

  async subscribeToChannels() {
    await this.subscriber.subscribe(
      CHANNELS.BLOCKCHAIN,
      (message) => this.handleMessage(CHANNELS.BLOCKCHAIN, message)
    );

    await this.subscriber.subscribe(
      CHANNELS.TRANSACTION,
      (message) => this.handleMessage(CHANNELS.TRANSACTION, message)
    );

    await this.subscriber.subscribe(
      CHANNELS.CLEAR_TRANSACTIONS,
      (message) => this.handleMessage(CHANNELS.CLEAR_TRANSACTIONS, message)
    );

    await this.subscriber.subscribe(
      CHANNELS.TEST,
      (message) => this.handleMessage(CHANNELS.TEST, message)
    );

    console.log('📡 Listening on channels...');
  }

  handleMessage(channel, message) {
    const parsedMessage = JSON.parse(message);

    switch (channel) {
      case CHANNELS.BLOCKCHAIN:
        this.blockchain.replaceChain(parsedMessage, true, () => {
          this.transactionPool.clearBlockchainTransactions({
            chain: parsedMessage
          });

          console.log('⛓ Chain Replaced');
        });
        break;

      case CHANNELS.TRANSACTION:
        if (
          this.transactionPool.transactionMap &&
          this.transactionPool.transactionMap[parsedMessage.id]
        ) {
          return;
        }

        this.transactionPool.setTransaction(parsedMessage);
        console.log('💸 Transaction Added');
        break;

      case CHANNELS.CLEAR_TRANSACTIONS:
        this.transactionPool.clear();
        console.log('🧹 Transactions Cleared');
        break;

      case CHANNELS.TEST:
        console.log('🧪 Test Message:', parsedMessage);
        break;

      default:
        return;
    }
  }

  async publish({ channel, message }) {
    try {
      await this.publisher.publish(channel, message);
    } catch (error) {
      console.error('Publish Error:', error);
    }
  }

  broadcastChain() {
    this.publish({
      channel: CHANNELS.BLOCKCHAIN,
      message: JSON.stringify(this.blockchain.chain)
    });
  }

  broadcastTransaction(transaction) {
    this.publish({
      channel: CHANNELS.TRANSACTION,
      message: JSON.stringify(transaction)
    });
  }

  broadcastClearTransactions() {
    this.publish({
      channel: CHANNELS.CLEAR_TRANSACTIONS,
      message: JSON.stringify({})
    });
  }
}

module.exports = PubSub;