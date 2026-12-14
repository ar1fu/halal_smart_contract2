
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("HalalSupplyChainModule", (m) => {
  const halalSupplyChain = m.contract("HalalSupplyChain");

  return { halalSupplyChain };
});
