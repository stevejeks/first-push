import { 
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

import { useEffect, useState } from 'react';
import API from './services/api';
import { ToastContainer, toast } from 'react-toastify';
import { motion } from 'framer-motion';

import 'react-toastify/dist/ReactToastify.css';

function App() {
  const [blocks, setBlocks] = useState([]);
  const [walletInfo, setWalletInfo] = useState({});

  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');

  const [transactionPool, setTransactionPool] = useState([]);

  const [isMining, setIsMining] = useState(false);

  const [expandedBlock, setExpandedBlock] = useState(null);

  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchBlocks();
    fetchWalletInfo();
    fetchTransactionPool();

    const interval = setInterval(() => {
      fetchBlocks();
      fetchWalletInfo();
      fetchTransactionPool();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchBlocks = async () => {
    try {
      const response = await API.get('/blocks', {
        headers: {
          'Cache-Control': 'no-cache'
        }
      });

      setBlocks(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchWalletInfo = async () => {
    try {
      const response = await API.get('/wallet-info');

      setWalletInfo(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchTransactionPool = async () => {
    try {
      const response = await API.get('/transaction-pool-map');

      setTransactionPool(Object.values(response.data));
    } catch (error) {
      console.error(error);
    }
  };

  const createTransaction = async () => {
    try {
      await API.post('/transact', {
        recipient,
        amount
      });

      toast.success('Transaction created successfully');

      await fetchTransactionPool();

      setRecipient('');
      setAmount('');
    } catch (error) {
      console.error(error);

      toast.error('Error creating transaction');
    }
  };

  const mineTransactions = async () => {
    try {
      setIsMining(true);

      await API.get('/mine-transactions');

      await fetchBlocks();
      await fetchTransactionPool();
      await fetchWalletInfo();

      toast.success('Transactions mined successfully');
    } catch (error) {
      console.error(error);

      toast.error('Error mining transactions');
    } finally {
      setIsMining(false);
    }
  };

  const totalTransactions = blocks.reduce(
    (total, block) => 
    total + (block.data? block.data.length : 0),
    0
  );

  const filteredBlocks = blocks.filter((block) => {
    const blockString = JSON.stringify(block).toLowerCase();

    return blockString.includes(search.toLowerCase());
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
      className="min-h-screen bg-black text-white p-8 overflow-hidden relative"
    >
      {/* BACKGROUND GLOW EFFECTS */}

      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-cyan-500/20 blur-[120px] rounded-full"></div>

      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/20 blur-[120px] rounded-full"></div>

      {/* MAIN CONTENT */}

      <div className="relative z-10">
        {/* HEADER */}

        <motion.h1
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="text-7xl font-black tracking-[0.2em] text-cyan-400 mb-4 drop-shadow-[0_0_35px_rgba(34,211,238,0.9)]"
        >
          CRYPTERRA
        </motion.h1>

        <p className="text-zinc-400 text-xl tracking-wide mb-6">
          Decentralized Blockchain Infrastructure
        </p>

        <div className="flex items-center gap-3 mb-12">
          <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse shadow-[0_0_20px_rgba(74,222,128,1)]"></div>

          <p className="text-green-400 font-semibold tracking-[0.2em]">
            NETWORK ACTIVE
          </p>
        </div>

        {/* ANALYTICS */}

        <div className="grid md:grid-cols-4 gap-6 mb-10">
          <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
            <h3 className="text-zinc-400 mb-2">
              Total Blocks
            </h3>

            <p className="text-4xl font-black text-cyan-400">
              {blocks.length}
            </p>
          </div>

          <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
            <h3 className="text-zinc-400 mb-2">
              Pending Transactions
            </h3>

            <p className="text-4xl font-black text-cyan-400">
              {transactionPool.length}
            </p>
          </div>

          <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 mb-10 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
  <h2 className="text-2xl font-bold text-cyan-400 mb-6">
    Live Transaction Feed
  </h2>

  {transactionPool.length === 0 ? (
    <p className="text-zinc-500">
      No live transactions
    </p>
  ) : (
    <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
      {transactionPool.map((transaction, index) => (
        <div
          key={index}
          className="bg-black/40 border border-zinc-800 rounded-xl p-4 hover:border-cyan-500 transition-all duration-300"
        >
          <p className="break-all text-sm text-zinc-300">
            <span className="text-cyan-400 font-bold">
              Sender:
            </span>{' '}
            {transaction.input.address}
          </p>

          {Object.entries(transaction.outputMap || {}).map(
            ([recipient, amount]) => (
              <p
                key={recipient}
                className="break-all text-sm text-zinc-400 mt-2"
              >
                <span className="text-cyan-400">
                  Recipient:
                </span>{' '}
                {recipient}

                {' | '}

                <span className="text-cyan-400">
                  Amount:
                </span>{' '}
                {amount}
              </p>
            )
          )}
        </div>
      ))}
    </div>
  )}
</div>

      <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
  <h3 className="text-zinc-400 mb-2">
    Wallet Balance
  </h3>

  <p className="text-4xl font-black text-cyan-400">
    {walletInfo.balance}
  </p>
</div>

 <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
  <h3 className="text-zinc-400 mb-2">
    Total Transactions
  </h3>

  <p className="text-4xl font-black text-cyan-400">
    {totalTransactions}
  </p>
 </div>

          <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
            <h3 className="text-zinc-400 mb-2">
              Wallet Balance
            </h3>

            <p className="text-4xl font-black text-cyan-400">
              {walletInfo.balance}
            </p>
          </div>

          <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
            <h3 className="text-zinc-400 mb-2">
              Total Transactions
            </h3>

            <p className="text-4xl font-black text-cyan-400">
              {totalTransactions}
            </p>
          </div>
        </div>

        {/* WALLET INFO */}

        <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)] mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]">
            Wallet Info
          </h2>

          <p className="break-all">
            <span className="text-cyan-400">
              Address:
            </span>{' '}
            {walletInfo.address}
          </p>

          <p className="mt-2">
            <span className="text-cyan-400">
              Balance:
            </span>{' '}
            {walletInfo.balance}
          </p>
        </div>

        {/* CREATE TRANSACTION */}

        <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)] mb-10">
          <h2 className="text-2xl font-semibold mb-6 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]">
            Create Transaction
          </h2>

          <input
            type="text"
            placeholder="Recipient Address"
            value={recipient}
            onChange={(e) =>
              setRecipient(e.target.value)
            }
            className="w-full p-4 rounded-xl bg-black/60 border border-cyan-900/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all duration-300 mb-4"
          />

          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value)
            }
            className="w-full p-4 rounded-xl bg-black/60 border border-cyan-900/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all duration-300 mb-4"
          />

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={createTransaction}
            className="bg-cyan-500 hover:bg-cyan-400 hover:shadow-[0_0_25px_rgba(34,211,238,0.8)] transition-all duration-300 text-black font-black px-8 py-4 rounded-xl"
          >
            Send Transaction
          </motion.button>
        </div>

        {/* PENDING TRANSACTIONS */}

        <div className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 shadow-[0_0_40px_rgba(34,211,238,0.08)] mb-10">
          <h2 className="text-2xl font-semibold mb-6 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]">
            Pending Transactions
          </h2>

          {transactionPool.length === 0 ? (
            <p className="text-zinc-500">
              No pending transactions
            </p>
          ) : (
            transactionPool.map(
              (transaction, index) => (
                <div
                  key={index}
                  className="bg-black/40 border border-cyan-900/20 rounded-xl p-4 mb-4"
                >
                  <p className="break-all">
                    <span className="text-cyan-400">
                      Sender:
                    </span>{' '}
                    {transaction.input.address}
                  </p>

                  {Object.entries(
                    transaction.outputMap || {}
                  ).map(
                    ([recipient, amount]) => (
                      <p
                        key={recipient}
                        className="break-all mt-2"
                      >
                        <span className="text-cyan-400">
                          Recipient:
                        </span>{' '}
                        {recipient}

                        {' | '}

                        <span className="text-cyan-400">
                          Amount:
                        </span>{' '}
                        {amount}
                      </p>
                    )
                  )}
                </div>
              )
            )
          )}
        </div>

        {/* MINE BUTTON */}

        <div className="mb-12">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={mineTransactions}
            disabled={isMining}
            className={`text-black font-black px-8 py-4 rounded-xl transition-all duration-300 ${
              isMining
                ? 'bg-zinc-700 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-400 hover:shadow-[0_0_25px_rgba(74,222,128,0.8)]'
            }`}
          >
            {isMining
              ? 'Mining...'
              : 'Mine Transactions'}
          </motion.button>
        </div>

      <div className="mb-8">
         <input
         type="text"
         placeholder="Search blocks, wallets, transactions..."
         value={search}
         onChange={(e) => setSearch(e.target.value)}
         className="w-full bg-zinc-900/60 border border-cyan-500/20 rounded-2xl p-4 text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_25px_rgba(34,211,238,0.2)] transition-all duration-300"
        />
      </div>

        {/* BLOCKCHAIN EXPLORER */}

        <h2 className="text-3xl font-bold mb-8 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.7)]">
          Blockchain Explorer
        </h2>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 max-h-[800px] overflow-y-auto pr-2">
          {filteredBlocks.map((block, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: index * 0.05
              }}
              onClick={() =>
                setExpandedBlock(
                  expandedBlock === index
                    ? null
                    : index
                )
              }
              className="bg-zinc-900/40 backdrop-blur-xl border border-cyan-500/10 rounded-2xl p-6 hover:border-cyan-400 hover:shadow-[0_0_35px_rgba(34,211,238,0.25)] hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            >
              {index === 0 && (
                <div className="inline-block bg-cyan-500 text-black text-sm font-bold px-3 py-1 rounded-full mb-4">
                  Genesis Block
                </div>
              )}

              <p>
                <span className="text-cyan-400">
                  Block:
                </span>{' '}
                {index}
              </p>

              <p className="break-all">
                <span className="text-cyan-400">
                  Hash:
                </span>{' '}
                {block.hash.substring(0, 25)}...
              </p>

              <p className="break-all">
                <span className="text-cyan-400">
                  Previous Hash:
                </span>{' '}
                {block.previousHash?.substring(
                  0,
                  25
                )}
                ...
              </p>

              <p>
                <span className="text-cyan-400">
                  Difficulty:
                </span>{' '}
                {block.difficulty}
              </p>

              <p>
                <span className="text-cyan-400">
                  Transactions:
                </span>{' '}
                {block.data.length}
              </p>

              <p>
                <span className="text-cyan-400">
                  Nonce:
                </span>{' '}
                {block.nonce}
              </p>

              <p>
                <span className="text-cyan-400">
                  Timestamp:
                </span>{' '}
                {new Date(
                  block.timestamp
                ).toLocaleString()}
              </p>

              {expandedBlock === index && (
                <div className="mt-6 border-t border-zinc-700 pt-4 space-y-4">
                  <h3 className="text-cyan-400 font-bold text-lg">
                    Transactions
                  </h3>

                  {block.data.length === 0 ? (
                    <p className="text-zinc-500">
                      No transactions
                    </p>
                  ) : (
                    block.data.map(
                      (transaction, txIndex) => (
                        <div
                          key={txIndex}
                          className="bg-black/40 border border-cyan-900/20 rounded-xl p-4"
                        >
                          {transaction.input ? (
                            <>
                              <p className="break-all">
                                <span className="text-cyan-400">
                                  Sender:
                                </span>{' '}
                                {
                                  transaction.input
                                    .address
                                }
                              </p>

                              {Object.entries(
                                transaction.outputMap ||
                                  {}
                              ).map(
                                ([
                                  recipient,
                                  amount
                                ]) => (
                                  <p
                                    key={recipient}
                                    className="break-all mt-2"
                                  >
                                    <span className="text-cyan-400">
                                      Recipient:
                                    </span>{' '}
                                    {recipient}

                                    {' | '}

                                    <span className="text-cyan-400">
                                      Amount:
                                    </span>{' '}
                                    {amount}
                                  </p>
                                )
                              )}
                            </>
                          ) : (
                            <p className="text-zinc-500">
                              Raw Data
                            </p>
                          )}
                        </div>
                      )
                    )
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        <ToastContainer
          position="top-right"
          autoClose={3000}
          theme="dark"
        />
      </div>
    </motion.div>
  );
}

export default App;