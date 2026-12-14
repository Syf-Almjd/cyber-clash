import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./game.css";

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const description =
  "A red-vs-blue tower fight you play by typing real security commands. Scan weaknesses with nmap, patch towers, read the IDS log and smash the enemy Mainframe, with an AI coach in your corner.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Cyber Clash · Red vs Blue Arena", template: "%s · Cyber Clash" },
  description,
  applicationName: "Cyber Clash",
  keywords: ["cybersecurity game", "serious game", "red team", "blue team", "terminal game", "security education", "human-AI teaming"],
  openGraph: { type: "website", title: "Cyber Clash · Red vs Blue Arena", description, siteName: "Cyber Clash" },
  twitter: { card: "summary_large_image", title: "Cyber Clash · Red vs Blue Arena", description },
};

export const viewport: Viewport = { themeColor: "#14161e", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
