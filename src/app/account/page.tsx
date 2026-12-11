import type { Metadata } from "next";
import { AccountClient } from "@/components/os/account-client";

export const metadata: Metadata = {
  title: "Account & Backups • tripmeter",
};

export default function AccountPage() {
  return <AccountClient />;
}
