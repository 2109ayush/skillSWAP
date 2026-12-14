import type { Metadata } from "next";
import { SessionsView } from "@/components/SessionsView";

export const metadata: Metadata = {
  title: "My Sessions",
  description:
    "Track booked, completed, and cancelled sessions with live 2-hour refund countdowns and post-session ratings.",
  alternates: { canonical: "/sessions" },
};

export default function SessionsPage() {
  return <SessionsView />;
}
