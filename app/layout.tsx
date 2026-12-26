import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import { StoreProvider } from "@/components/store";
import { AuthProvider } from "@/components/auth-provider";
import { Nav, CartDrawer, Footer } from "@/components/chrome";
import { AgentWidget } from "@/components/agent-chat";
import { WhatsAppButton } from "@/components/whatsapp";
export const metadata = {
  title: "Chahida চাহিদা — প্রতিদিনের চাহিদা, এক ঠিকানায়",
  description:
    "Smart multi-category e-commerce with AI agent, bKash/Nagad/Rocket/Stripe/COD and digital warranty vault.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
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
