import type { Metadata } from "next";
import { ExpensesClient } from "@/components/os/expenses-client";

export const metadata: Metadata = {
  title: "Expense Ledger • tripmeter",
};

export default function ExpensesPage() {
  return <ExpensesClient />;
}
