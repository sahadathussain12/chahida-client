import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import { StoreProvider } from "@/components/store";
import { AuthProvider } from "@/components/auth-provider";
import { Nav, CartDrawer, Footer } from "@/components/chrome";
import { AgentWidget } from "@/components/agent-chat";
import { WhatsAppButton } from "@/components/whatsapp";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";
export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Chahida — Your everyday needs, one address", template: "%s | Chahida" },
  description: "Your everyday needs, one address — multi-category e-commerce, AI assistant, COD and digital warranty vault.",
  icons: { icon: "/chahida-icon.svg", shortcut: "/chahida-icon.svg", apple: "/chahida-icon.svg" },
  openGraph: { title: "Chahida", description: "Your everyday needs, one address.", url: SITE, siteName: "Chahida", locale: "en_BD", type: "website" },
  twitter: { card: "summary_large_image", title: "Chahida", description: "Your everyday needs, one address." },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AuthProvider>
          <Nav />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
          <CartDrawer />
          <AgentWidget />
          <WhatsAppButton />
          <ToastContainer position="top-center" theme="light" autoClose={2200} />
        </AuthProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
