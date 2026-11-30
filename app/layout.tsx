import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ 
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-inter"
});

export const metadata: Metadata = {
  title: "Strands Chat: try Strands Agents with your own key",
  description: "A browser playground for the Strands Agents SDK. Bring an Anthropic, OpenAI or Bedrock key, watch tool calls, and keep your chat history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
