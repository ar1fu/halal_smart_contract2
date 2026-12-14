import { BrowserProvider } from "ethers";

export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  const provider = new BrowserProvider(window.ethereum);

  const accounts = await provider.send(
    "eth_requestAccounts",
    []
  );

  const signer = await provider.getSigner();

  return {
    address: accounts[0],
    signer,
    provider,
  };
}

export async function getConnectedWallet() {
  if (!window.ethereum) {
    return null;
  }

  const provider = new BrowserProvider(window.ethereum);

  const accounts = await provider.send("eth_accounts", []);

  if (accounts.length === 0) {
    return null;
  }

  const network = await provider.getNetwork();

  return {
    address: accounts[0],
    chainId: Number(network.chainId),
  };
}