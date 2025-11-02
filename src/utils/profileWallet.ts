export interface Transaction {
  id: string;
  type: "deposit" | "withdraw" | "donation_sent" | "donation_received" | "upload_fee" | "send";
  amount: number;
  timestamp: string;
  description: string;
  txHash?: string;
  irysReceiptId?: string;
}

export interface ProfileWallet {
  balance: number;
  transactions: Transaction[];
  profileAddress?: string; // Derived from main wallet address
}

export const getProfileWallet = (address: string): ProfileWallet => {
  const stored = localStorage.getItem(`profileWallet_${address}`);
  if (stored) {
    return JSON.parse(stored);
  }
  return { balance: 0, transactions: [] };
};

export const saveProfileWallet = (address: string, wallet: ProfileWallet): void => {
  localStorage.setItem(`profileWallet_${address}`, JSON.stringify(wallet));
};

export const addTransaction = (
  address: string,
  type: Transaction["type"],
  amount: number,
  description: string,
  txHash?: string
): ProfileWallet => {
  const wallet = getProfileWallet(address);
  
  const newTransaction: Transaction = {
    id: Date.now().toString(),
    type,
    amount,
    timestamp: new Date().toISOString(),
    description,
    txHash,
  };

  const updatedWallet = {
    ...wallet,
    transactions: [newTransaction, ...wallet.transactions],
  };

  saveProfileWallet(address, updatedWallet);
  return updatedWallet;
};

export const updateBalance = (
  address: string,
  amount: number,
  operation: "add" | "subtract"
): ProfileWallet => {
  const wallet = getProfileWallet(address);
  
  const updatedWallet = {
    ...wallet,
    balance: operation === "add" 
      ? wallet.balance + amount 
      : wallet.balance - amount,
  };

  saveProfileWallet(address, updatedWallet);
  return updatedWallet;
};

export const deductUploadFee = (address: string): { success: boolean; message: string; wallet?: ProfileWallet } => {
  const wallet = getProfileWallet(address);
  const uploadFee = 0.01;

  if (wallet.balance < uploadFee) {
    return {
      success: false,
      message: `Insufficient profile wallet balance. You need ${uploadFee} IRYS. Please deposit funds to your profile wallet.`,
    };
  }

  const updatedWallet = updateBalance(address, uploadFee, "subtract");
  addTransaction(address, "upload_fee", uploadFee, "File upload fee");

  return {
    success: true,
    message: "Upload fee deducted from profile wallet",
    wallet: updatedWallet,
  };
};

export const deductDonationFee = (
  address: string,
  donationAmount: number
): { success: boolean; message: string; wallet?: ProfileWallet } => {
  const wallet = getProfileWallet(address);
  const transactionFee = 0.01;
  const totalAmount = donationAmount + transactionFee;

  if (wallet.balance < totalAmount) {
    return {
      success: false,
      message: `Insufficient profile wallet balance. You need ${totalAmount.toFixed(4)} IRYS (including 0.01 IRYS fee). Please deposit funds to your profile wallet.`,
    };
  }

  const updatedWallet = updateBalance(address, totalAmount, "subtract");
  
  return {
    success: true,
    message: "Donation and fee deducted from profile wallet",
    wallet: updatedWallet,
  };
};

export const receiveDonation = (
  address: string,
  amount: number,
  fromAddress: string,
  txHash?: string
): ProfileWallet => {
  const updatedWallet = updateBalance(address, amount, "add");
  addTransaction(
    address,
    "donation_received",
    amount,
    `Received ${amount} IRYS from ${fromAddress.slice(0, 6)}...${fromAddress.slice(-4)}`,
    txHash
  );
  return updatedWallet;
};
