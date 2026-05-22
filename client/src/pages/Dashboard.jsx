import Navbar from '../components/Navbar';
import WallerCard from '../components/WalletCard';
import TransactionForm from '../components/TransactionForm';
import Transaction from '../components/TransactionPool';

const Dashboard = ({
  WalletInfo,
  mineTransactions,
  conductTransaction,
  transactionPoolMap,
  blocks
}) => {
  return (
    <div className="dashboard">
      <Navbar />

      <div className="dashboard-grid">
        <walletCard
          walletInfo={walletInfo}
          mineTransactions={mineTransactions}
          />

          <TransactionForm
          conductTransaction={conductTransaction}
          />
          </div>

          <TransactionPool transactionPoolMap={transactionPoolMap} />
          </div>
  );
};

export default Dashboard;