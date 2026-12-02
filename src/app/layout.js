import { Inter } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import "./bondy-prototype.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

import AppToaster from "@/components/AppToaster";
import LocationManager from "@/components/LocationManager";
import { SocketProvider } from "@/context/SocketContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthGuardProvider } from "@/context/AuthGuardContext";
import AuthRequiredModal from "@/components/Modal/AuthRequiredModal";

export default function RootLayout({ children }) {
  return (
    <html lang="mn">
      <body className={inter.variable}>
        <AppToaster />
        <LocationManager />
        <LanguageProvider>
          <SocketProvider>
            <AuthGuardProvider>
              {children}
              <AuthRequiredModal />
            </AuthGuardProvider>
          </SocketProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
