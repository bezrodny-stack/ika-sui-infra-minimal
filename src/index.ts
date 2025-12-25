import fs from "fs";
import path from "path";

import { Transaction } from "@mysten/sui/transactions";
import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { fromB64 } from "@mysten/sui/utils";

async function main() {
  const keystorePath = path.join(
    process.env.HOME!,
    ".sui/sui_config/sui.keystore"
  );

  const keystore: string[] = JSON.parse(
    fs.readFileSync(keystorePath, "utf8")
  );

  if (keystore.length === 0) {
    throw new Error("Keystore is empty");
  }

  // Sui keystore format: [scheme_byte | secret_key]
  const raw = fromB64(keystore[0]);
  const secretKey = raw.slice(1); // ed25519 → 32 bytes

  const keypair = Ed25519Keypair.fromSecretKey(secretKey);
  const address = keypair.getPublicKey().toSuiAddress();

  console.log("Signer address:", address);

  const client = new SuiClient({
    url: getFullnodeUrl("testnet"),
  });

  const tx = new Transaction();

  const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(1_000_000)]);
  tx.transferObjects([coin], tx.pure.address(address));

  const res = await client.signAndExecuteTransaction({
    signer: keypair,
    transaction: tx,
  });

  console.log("TX digest:", res.digest);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
