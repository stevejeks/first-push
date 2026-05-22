const WalletCard = ({ walletInfo, mineTransactions }) => {
  return (
    <div className="card">
      <h2>Wallet</h2>

      <p>
        <strong>Balance:</strong> {walletInfo.balance}
      </p>

       <p className="address">
          {walletInfo.address}
        </p>

        <button onClick={mineTransactions}>
          Mine Transactions
        </button>
    </div>
  );
};

export default WalletCard;