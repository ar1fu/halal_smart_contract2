
import { BrowserProvider } from "ethers";

const SEPOLIA_CHAIN_ID = 11155111;

export async function checkNetwork() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  const provider = new BrowserProvider(window.ethereum);

  const network = await provider.getNetwork();

  const chainId = Number(network.chainId);

  return {
    chainId,
    isSepolia: chainId === SEPOLIA_CHAIN_ID,
    networkName: network.name,
  };
}
