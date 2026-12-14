import type { Metadata } from "next";
import { WalletView } from "@/components/WalletView";

export const metadata: Metadata = {
  title: "Credit Wallet",
  description:
    "View your reconciled time-credit balance (10 + ledger sum), total earned, total spent, and full transaction ledger.",
  alternates: { canonical: "/wallet" },
};

export default function WalletPage() {
  return <WalletView />;
}
