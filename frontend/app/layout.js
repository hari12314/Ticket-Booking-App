import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata = {
  title: "🎫 TicketApp — Book Events Online",
  description: "Book movie, bus, concert, and show tickets instantly.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {/* Toast notifications (success/error popups) */}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1e293b",
              color: "#f1f5f9",
              border: "1px solid #334155",
              borderRadius: "12px",
            },
            success: { iconTheme: { primary: "#22c55e", secondary: "#fff" } },
            error: { iconTheme: { primary: "#ef4444", secondary: "#fff" } },
          }}
        />
        {children}
      </body>
    </html>
  );
}
