      const express = require('express');
      const axios = require('axios');
      const Blockchain = require('./blockchain');
      const PubSub = require('./app/pubsub');
      const bodyParser = require('body-parser');
      const request = require('request');
      const path = require('path');
      const cors = require('cors');
      const Transaction = require ('./wallet/transaction');
      const TransactionPool = require('./wallet/transaction.pool');
      const Wallet = require('./wallet/index');
      const TransactionMiner = require('./app/transaction-miner');



      const app = express();
      app.disable('etag');
      const blockchain = new Blockchain();
      const transactionPool = new TransactionPool();
      const wallet = new Wallet();
      const pubsub = new PubSub({ blockchain, transactionPool });
      const transactionMiner = new TransactionMiner({ blockchain, transactionPool, wallet, pubsub });

      const DEFAULT_PORT = 3000;
      const ROOT_NODE_ADDRESS = `http://localhost:${DEFAULT_PORT}`;

      
      app.use(bodyParser.json());
      app.use(express.static(path.join(__dirname, 'client')));
      app.use(cors());


      app.get('/api/blocks', (req, res) => {
        res.json(blockchain.chain);
      });

      app.post('/api/mine', (req, res) => {
     const { data } = req.body;

     blockchain.addBlock({ data });

      pubsub.broadcastChain();

      res.redirect('/api/blocks');
     });

      app.post('/api/transact', (req, res) => {
      const { recipient, amount } = req.body;

     let transaction = transactionPool.existingTransaction({
     inputAddress: wallet.publicKey
     });

      try {
        if (transaction) {
          transaction.update({ senderWallet: wallet, recipient, amount });

        } else {
          transaction = wallet.createTransaction({  recipient, amount, chain: blockchain.chain});
        }
       
   } catch (error) {
    return res.status(400).json({
      type: 'error',
      message: error.message
    });
  }

     transactionPool.setTransaction(transaction);

     console.log('Transaction Pool:', transactionPool.transactionMap);

     pubsub.broadcastTransaction(transaction);

    res.json({
     type: 'success',
     transaction
  });
});

 app.get('/api/transaction-pool-map', (req, res) => {
  res.json(transactionPool.transactionMap); 
});

const syncWithRootState = async () => {
   try {
    const response = await axios.get(`${ROOT_NODE_ADDRESS}/api/blocks`);
       const rootChain = response.data;
         
       console.log('Synchronizing chains...');
          blockchain.replaceChain(rootChain);
        
        } catch (error) {
            console.error('Error synchronizing chains:', error.message);    
        } 
      };
    app.get('/api/mine-transactions', (req, res) => {
    transactionMiner.mineTransactions();

    res.redirect('/api/blocks');
   });

      app.get('/api/wallet-info', (req, res) => {
  const address = wallet.publicKey;

  const balance = Wallet.calculateBalance({
    chain: blockchain.chain,
    address
  });

  res.json({
    address,
    balance
  });

  app.get('*',(req, res ) => {
  res.sendFile(path.join(__dirname, 'client/index.html'));
   });
 });
      let PEER_PORT;

      if (process.env.GENERATE_PEER_PORT === 'true') {
        PEER_PORT = DEFAULT_PORT + Math.ceil(Math.random() * 1000);
      }

      const PORT = PEER_PORT || DEFAULT_PORT;    
      app.listen(PORT, () => {
        console.log(`listening at localhost:${PORT}`);

        if (PORT !== DEFAULT_PORT){
            syncWithRootState();

            request({ url: `${ROOT_NODE_ADDRESS}/api/transaction-pool-map` }, (error, response, body) => {
        if (!error && response.statusCode === 200) {
          const rootTransactionPoolMap = JSON.parse(body);

          console.log('replace transaction pool map with', rootTransactionPoolMap);

          transactionPool.setMap(rootTransactionPoolMap);
        }
      });

        }
      });   
      