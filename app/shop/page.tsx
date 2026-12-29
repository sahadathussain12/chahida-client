import type { Metadata } from "next";
import Home from "../page";

export const metadata: Metadata = {
  title: "Shop",
  description: "Shop all Chahida products — electronics, home, fashion, grocery and more, with COD and digital warranty vault.",
};

// Dedicated /shop route: same live DB catalog, categories, search and
// filters as the home storefront, so the Shop nav link lands on a real
// shop page instead of bouncing back to home.
export default function ShopPage() {
  return <Home />;
}
