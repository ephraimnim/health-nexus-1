import { WebUploader } from "@irys/web-upload";
import { WebEthereum } from "@irys/web-upload-ethereum";
import { ViemV2Adapter } from "@irys/web-upload-ethereum-viem-v2";
import { createWalletClient, createPublicClient, custom } from "viem";
import { irysTestnet } from "./wagmi";

export const IRYS_TESTNET_CONFIG = {
  nodeUrl: "https://devnet.irys.xyz",
  rpcUrl: "https://testnet-rpc.irys.xyz/v1/execution-rpc",
  chainId: 1270,
  chainName: "Irys Testnet",
  nativeCurrency: {
    name: "IRYS",
    symbol: "IRYS",
    decimals: 18,
  },
  blockExplorerUrl: "https://testnet-explorer.irys.xyz",
  gatewayUrl: "https://gateway.irys.xyz",
};

export const getIrysUploader = async () => {
  try {
    if (!window.ethereum) {
      throw new Error("No Ethereum provider found");
    }

    const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });

    const walletClient = createWalletClient({
      account,
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const publicClient = createPublicClient({
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const webIrys = await WebUploader(WebEthereum)
      .withAdapter(ViemV2Adapter(walletClient, { publicClient }))
      .withRpc(IRYS_TESTNET_CONFIG.rpcUrl)
      .devnet();
    
    return webIrys;
  } catch (error) {
    console.error("Error initializing Irys uploader:", error);
    throw error;
  }
};

export const uploadToIrys = async (uploader: any, data: any, tags: Array<{ name: string; value: string }>) => {
  try {
    const receipt = await uploader.upload(JSON.stringify(data), { tags });
    return {
      id: receipt.id,
      url: `${IRYS_TESTNET_CONFIG.gatewayUrl}/${receipt.id}`,
    };
  } catch (error) {
    console.error("Error uploading to Irys:", error);
    throw error;
  }
};

export const uploadFileToIrys = async (uploader: any, file: File, tags: Array<{ name: string; value: string }>) => {
  try {
    // Check balance before upload
    const balance = await uploader.getLoadedBalance();
    console.log("Irys balance:", balance.toString());
    
    // Storage fee: 0.01 IRYS
    const storageFee = BigInt(0.01 * 1e18);
    
    // Fund if needed (this will prompt user to add funds)
    if (balance < storageFee) {
      throw new Error("Insufficient Irys balance. You need at least 0.01 IRYS to upload. Please fund your wallet at https://irys.xyz/faucet");
    }
    
    const receipt = await uploader.uploadFile(file, { tags });
    return {
      id: receipt.id,
      url: `${IRYS_TESTNET_CONFIG.gatewayUrl}/${receipt.id}`,
    };
  } catch (error) {
    console.error("Error uploading file to Irys:", error);
    throw error;
  }
};

export const sendIrysTokens = async (toAddress: string, amount: string) => {
  try {
    if (!window.ethereum) {
      throw new Error("No Ethereum provider found");
    }

    const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });

    const walletClient = createWalletClient({
      account: account as `0x${string}`,
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const publicClient = createPublicClient({
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });
    
    // Check balance first
    const balance = await publicClient.getBalance({ address: account as `0x${string}` });
    console.log("Wallet balance:", balance.toString());
    
    // Transaction fee: 0.01 IRYS
    const transactionFee = BigInt(0.01 * 1e18);
    const donationAmount = BigInt(parseFloat(amount) * 1e18);
    const totalAmount = donationAmount + transactionFee;
    
    if (balance < totalAmount) {
      throw new Error(`Insufficient balance. You need ${(Number(totalAmount) / 1e18).toFixed(4)} IRYS (including 0.01 IRYS fee). Please fund your wallet.`);
    }
    
    // Send native IRYS tokens (donation + fee)
    const hash = await walletClient.sendTransaction({
      account: account as `0x${string}`,
      to: toAddress as `0x${string}`,
      value: totalAmount,
      chain: irysTestnet,
    });

    // Wait for transaction confirmation
    await publicClient.waitForTransactionReceipt({ hash });

    return {
      hash,
      explorerUrl: `${IRYS_TESTNET_CONFIG.blockExplorerUrl}/tx/${hash}`,
    };
  } catch (error: any) {
    console.error("Error sending IRYS tokens:", error);
    // Provide more helpful error messages
    if (error.message?.includes('insufficient funds')) {
      throw new Error('Insufficient IRYS balance. Please fund your wallet at https://irys.xyz/faucet');
    }
    throw error;
  }
};

// Generate deterministic profile wallet address from main wallet
export const getProfileWalletAddress = (mainAddress: string): string => {
  // Simple derivation: append a suffix to create a unique profile address
  // In production, use proper key derivation or smart contract
  return `${mainAddress.slice(0, -4)}PROF` as `0x${string}`;
};

// Deposit: Send from main wallet to profile wallet address
export const depositToProfileWallet = async (amount: string, mainAddress: string) => {
  try {
    if (!window.ethereum) {
      throw new Error("No Ethereum provider found");
    }

    const walletClient = createWalletClient({
      account: mainAddress as `0x${string}`,
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const publicClient = createPublicClient({
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const profileAddress = getProfileWalletAddress(mainAddress);
    const depositAmount = BigInt(parseFloat(amount) * 1e18);
    const transactionFee = BigInt(0.01 * 1e18);
    const totalAmount = depositAmount + transactionFee;

    // Check main wallet balance
    const balance = await publicClient.getBalance({ address: mainAddress as `0x${string}` });
    
    if (balance < totalAmount) {
      throw new Error(`Insufficient balance. You need ${(Number(totalAmount) / 1e18).toFixed(4)} IRYS (including 0.01 IRYS fee).`);
    }

    // Send transaction from main wallet to profile wallet
    const hash = await walletClient.sendTransaction({
      account: mainAddress as `0x${string}`,
      to: profileAddress as `0x${string}`,
      value: depositAmount,
      chain: irysTestnet,
    });

    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    return {
      hash,
      receipt,
      explorerUrl: `${IRYS_TESTNET_CONFIG.blockExplorerUrl}/tx/${hash}`,
    };
  } catch (error: any) {
    console.error("Error depositing to profile wallet:", error);
    if (error.message?.includes('insufficient funds')) {
      throw new Error('Insufficient IRYS balance. Please fund your wallet at https://irys.xyz/faucet');
    }
    throw error;
  }
};

// Withdraw: Send from profile wallet to main wallet address
export const withdrawFromProfileWallet = async (amount: string, mainAddress: string) => {
  try {
    if (!window.ethereum) {
      throw new Error("No Ethereum provider found");
    }

    const profileAddress = getProfileWalletAddress(mainAddress);

    const walletClient = createWalletClient({
      account: profileAddress as `0x${string}`,
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const publicClient = createPublicClient({
      chain: irysTestnet,
      transport: custom(window.ethereum),
    });

    const withdrawAmount = BigInt(parseFloat(amount) * 1e18);
    const transactionFee = BigInt(0.01 * 1e18);
    const totalAmount = withdrawAmount + transactionFee;

    // Check profile wallet balance
    const balance = await publicClient.getBalance({ address: profileAddress as `0x${string}` });
    
    if (balance < totalAmount) {
      throw new Error(`Insufficient profile wallet balance. You need ${(Number(totalAmount) / 1e18).toFixed(4)} IRYS (including 0.01 IRYS fee).`);
    }

    // Send transaction from profile wallet to main wallet
    const hash = await walletClient.sendTransaction({
      account: profileAddress as `0x${string}`,
      to: mainAddress as `0x${string}`,
      value: withdrawAmount,
      chain: irysTestnet,
    });

    // Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    return {
      hash,
      receipt,
      explorerUrl: `${IRYS_TESTNET_CONFIG.blockExplorerUrl}/tx/${hash}`,
    };
  } catch (error: any) {
    console.error("Error withdrawing from profile wallet:", error);
    if (error.message?.includes('insufficient funds')) {
      throw new Error('Insufficient profile wallet balance.');
    }
    throw error;
  }
};

// Save transaction receipt to Irys blockchain
export const saveTransactionReceiptToIrys = async (
  txData: {
    type: string;
    amount: string;
    from: string;
    to: string;
    txHash: string;
    timestamp: string;
  }
) => {
  try {
    const uploader = await getIrysUploader();
    
    const tags = [
      { name: "Content-Type", value: "application/json" },
      { name: "App-Name", value: "HealthNexus" },
      { name: "Transaction-Type", value: txData.type },
      { name: "From", value: txData.from },
      { name: "To", value: txData.to },
      { name: "Amount", value: txData.amount },
      { name: "Timestamp", value: txData.timestamp },
      { name: "TxHash", value: txData.txHash },
    ];

    const receipt = await uploader.upload(JSON.stringify(txData), { tags });
    
    return {
      id: receipt.id,
      url: `${IRYS_TESTNET_CONFIG.gatewayUrl}/${receipt.id}`,
    };
  } catch (error) {
    console.error("Error saving transaction receipt to Irys:", error);
    throw error;
  }
};
