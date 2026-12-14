import type { Metadata } from "next";
import { MentorView } from "@/components/MentorView";

export const metadata: Metadata = {
  title: "Mentor Desk",
  description:
    "Publish new peer skill offers with multi-slot schedules and mark taught sessions completed to earn time credits.",
  alternates: { canonical: "/mentor" },
};

export default function MentorPage() {
  return <MentorView />;
}
