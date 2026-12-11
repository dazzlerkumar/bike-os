import type { Metadata } from "next";
import { WishlistClient } from "@/components/os/wishlist-client";

export const metadata: Metadata = {
  title: "Gear Wishlist • tripmeter",
};

export default function WishlistPage() {
  return <WishlistClient />;
}
