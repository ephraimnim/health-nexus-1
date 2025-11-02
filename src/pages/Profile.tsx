import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Wallet, ArrowDownToLine, ArrowUpFromLine, Send, History, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import FaucetBanner from "@/components/FaucetBanner";
import { 
  sendIrysTokens, 
  depositToProfileWallet, 
  withdrawFromProfileWallet,
  saveTransactionReceiptToIrys,
  getProfileWalletAddress 
} from "@/config/irys";

interface Transaction {
  id: string;
  type: "deposit" | "withdraw" | "donation_sent" | "donation_received" | "upload_fee" | "send";
  amount: number;
  timestamp: string;
  description: string;
  txHash?: string;
  irysReceiptId?: string;
}

interface ProfileWallet {
  balance: number;
  transactions: Transaction[];
  profileAddress?: string;
}

export default function Profile() {
  const { address, isConnected } = useAccount();
  const { toast } = useToast();
  const [profileWallet, setProfileWallet] = useState<ProfileWallet>({ balance: 0, transactions: [] });
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [sendAddress, setSendAddress] = useState("");
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Load profile wallet from localStorage
  useEffect(() => {
    if (address) {
      const stored = localStorage.getItem(`profileWallet_${address}`);
      if (stored) {
        const wallet = JSON.parse(stored);
        setProfileWallet({
          ...wallet,
          profileAddress: getProfileWalletAddress(address),
        });
      } else {
        setProfileWallet({
          balance: 0,
          transactions: [],
          profileAddress: getProfileWalletAddress(address),
        });
      }
    }
  }, [address]);

  // Save profile wallet to localStorage
  const saveProfileWallet = (wallet: ProfileWallet) => {
    if (address) {
      localStorage.setItem(`profileWallet_${address}`, JSON.stringify(wallet));
      setProfileWallet(wallet);
    }
  };

  const addTransaction = async (
    type: Transaction["type"], 
    amount: number, 
    description: string, 
    txHash?: string,
    saveToIrys: boolean = true
  ) => {
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type,
      amount,
      timestamp: new Date().toISOString(),
      description,
      txHash,
    };

    // Save transaction receipt to Irys blockchain
    if (saveToIrys && txHash && address) {
      try {
        const irysReceipt = await saveTransactionReceiptToIrys({
          type,
          amount: amount.toString(),
          from: address,
          to: type === "deposit" ? getProfileWalletAddress(address) : address,
          txHash,
          timestamp: newTransaction.timestamp,
        });
        newTransaction.irysReceiptId = irysReceipt.id;
        
        toast({
          title: "Receipt Saved",
          description: "Transaction receipt saved to Irys blockchain",
        });
      } catch (error) {
        console.error("Failed to save receipt to Irys:", error);
        // Continue even if Irys save fails
      }
    }

    const updatedWallet = {
      ...profileWallet,
      transactions: [newTransaction, ...profileWallet.transactions],
    };
    saveProfileWallet(updatedWallet);
  };

  const handleDeposit = async () => {
    if (!address || !depositAmount) return;

    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount to deposit",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Execute blockchain transaction from main wallet to profile wallet
      const result = await depositToProfileWallet(amount.toString(), address);

      // Update internal balance
      const updatedWallet = {
        ...profileWallet,
        balance: profileWallet.balance + amount,
      };
      saveProfileWallet(updatedWallet);

      // Add transaction with blockchain hash
      await addTransaction(
        "deposit", 
        amount, 
        `Deposited ${amount} IRYS from main wallet`, 
        result.hash,
        true
      );

      toast({
        title: "Deposit Successful",
        description: `${amount} IRYS deposited to your profile wallet`,
      });

      setDepositAmount("");
      setIsDepositOpen(false);
    } catch (error: any) {
      console.error("Deposit error:", error);
      toast({
        title: "Deposit Failed",
        description: error.message || "Failed to deposit funds",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!address || !withdrawAmount) return;

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount to withdraw",
        variant: "destructive",
      });
      return;
    }

    if (amount > profileWallet.balance) {
      toast({
        title: "Insufficient Balance",
        description: "You don't have enough balance in your profile wallet",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Execute blockchain transaction from profile wallet to main wallet
      const result = await withdrawFromProfileWallet(amount.toString(), address);

      // Update internal balance
      const updatedWallet = {
        ...profileWallet,
        balance: profileWallet.balance - amount,
      };
      saveProfileWallet(updatedWallet);

      // Add transaction with blockchain hash
      await addTransaction(
        "withdraw", 
        amount, 
        `Withdrew ${amount} IRYS to main wallet`, 
        result.hash,
        true
      );

      toast({
        title: "Withdrawal Successful",
        description: `${amount} IRYS withdrawn to your main wallet`,
      });

      setWithdrawAmount("");
      setIsWithdrawOpen(false);
    } catch (error: any) {
      console.error("Withdraw error:", error);
      toast({
        title: "Withdrawal Failed",
        description: error.message || "Failed to withdraw funds",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSend = async () => {
    if (!address || !sendAmount || !sendAddress) return;

    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount to send",
        variant: "destructive",
      });
      return;
    }

    if (amount > profileWallet.balance) {
      toast({
        title: "Insufficient Balance",
        description: `You need ${amount.toFixed(4)} IRYS in your profile wallet`,
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Deduct from profile wallet first
      const updatedWallet = {
        ...profileWallet,
        balance: profileWallet.balance - amount,
      };
      saveProfileWallet(updatedWallet);

      // Send transaction (fee of 0.01 IRYS charged from main wallet by sendIrysTokens)
      const result = await sendIrysTokens(sendAddress, amount.toString());

      // Add transaction with blockchain hash
      await addTransaction(
        "send", 
        amount, 
        `Sent ${amount} IRYS to ${sendAddress.slice(0, 6)}...${sendAddress.slice(-4)}`, 
        result.hash,
        true
      );

      toast({
        title: "Transaction Successful",
        description: `${amount} IRYS sent successfully (0.01 IRYS fee charged from main wallet)`,
      });

      setSendAmount("");
      setSendAddress("");
      setIsSendOpen(false);
    } catch (error: any) {
      // Revert balance on error
      saveProfileWallet(profileWallet);
      
      console.error("Send error:", error);
      toast({
        title: "Transaction Failed",
        description: error.message || "Failed to send funds",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getTransactionIcon = (type: Transaction["type"]) => {
    switch (type) {
      case "deposit":
        return <ArrowDownToLine className="h-4 w-4 text-green-500" />;
      case "withdraw":
        return <ArrowUpFromLine className="h-4 w-4 text-blue-500" />;
      case "donation_sent":
      case "send":
        return <Send className="h-4 w-4 text-purple-500" />;
      case "donation_received":
        return <Plus className="h-4 w-4 text-green-500" />;
      case "upload_fee":
        return <Minus className="h-4 w-4 text-orange-500" />;
      default:
        return <History className="h-4 w-4" />;
    }
  };

  const getTransactionColor = (type: Transaction["type"]) => {
    switch (type) {
      case "deposit":
      case "donation_received":
        return "text-green-600";
      case "withdraw":
        return "text-blue-600";
      case "donation_sent":
      case "send":
        return "text-purple-600";
      case "upload_fee":
        return "text-orange-600";
      default:
        return "text-gray-600";
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <Navbar />
        <div className="container mx-auto px-4 py-20">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Connect Wallet</CardTitle>
              <CardDescription>Please connect your wallet to access your profile</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <Navbar />
      <FaucetBanner />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Profile Wallet
            </h1>
            <p className="text-gray-600">Manage your IRYS tokens and transactions</p>
            {profileWallet.profileAddress && (
              <p className="text-xs text-gray-500 font-mono">
                Profile Address: {profileWallet.profileAddress}
              </p>
            )}
          </div>

          {/* Balance Card */}
          <Card className="bg-gradient-to-br from-blue-600 to-purple-600 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-6 w-6" />
                Profile Wallet Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-5xl font-bold mb-6">
                {profileWallet.balance.toFixed(4)} IRYS
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Dialog open={isDepositOpen} onOpenChange={setIsDepositOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" className="w-full">
                      <ArrowDownToLine className="mr-2 h-4 w-4" />
                      Deposit
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Deposit IRYS</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="depositAmount">Amount (IRYS)</Label>
                        <Input
                          id="depositAmount"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                        />
                      </div>
                      <p className="text-sm text-gray-600">
                        Transaction fee: 0.01 IRYS (charged from main wallet)
                      </p>
                      <Button onClick={handleDeposit} disabled={isProcessing} className="w-full">
                        {isProcessing ? "Processing..." : "Deposit"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Dialog open={isWithdrawOpen} onOpenChange={setIsWithdrawOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" className="w-full">
                      <ArrowUpFromLine className="mr-2 h-4 w-4" />
                      Withdraw
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Withdraw IRYS</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="withdrawAmount">Amount (IRYS)</Label>
                        <Input
                          id="withdrawAmount"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                        />
                      </div>
                      <p className="text-sm text-gray-600">
                        Available: {profileWallet.balance.toFixed(4)} IRYS | Fee: 0.01 IRYS (charged from profile wallet)
                      </p>
                      <Button onClick={handleWithdraw} disabled={isProcessing} className="w-full">
                        {isProcessing ? "Processing..." : "Withdraw"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Dialog open={isSendOpen} onOpenChange={setIsSendOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" className="w-full">
                      <Send className="mr-2 h-4 w-4" />
                      Send
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Send IRYS</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="sendAddress">Recipient Address</Label>
                        <Input
                          id="sendAddress"
                          placeholder="0x..."
                          value={sendAddress}
                          onChange={(e) => setSendAddress(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="sendAmount">Amount (IRYS)</Label>
                        <Input
                          id="sendAmount"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={sendAmount}
                          onChange={(e) => setSendAmount(e.target.value)}
                        />
                      </div>
                      <p className="text-sm text-gray-600">
                        Fee: 0.01 IRYS (charged from main wallet) | Available: {profileWallet.balance.toFixed(4)} IRYS
                      </p>
                      <Button onClick={handleSend} disabled={isProcessing} className="w-full">
                        {isProcessing ? "Processing..." : "Send"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Transaction History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {profileWallet.transactions.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {profileWallet.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-100 rounded-full">
                          {getTransactionIcon(tx.type)}
                        </div>
                        <div>
                          <p className="font-medium">{tx.description}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(tx.timestamp).toLocaleString()}
                          </p>
                          <div className="flex gap-3 mt-1">
                            {tx.txHash && (
                              <a
                                href={`https://testnet-explorer.irys.xyz/tx/${tx.txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-600 hover:underline"
                              >
                                View Transaction
                              </a>
                            )}
                            {tx.irysReceiptId && (
                              <a
                                href={`https://gateway.irys.xyz/${tx.irysReceiptId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-purple-600 hover:underline"
                              >
                                View Receipt on Irys
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className={`text-lg font-semibold ${getTransactionColor(tx.type)}`}>
                        {tx.type === "deposit" || tx.type === "donation_received" ? "+" : "-"}
                        {tx.amount.toFixed(4)} IRYS
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
