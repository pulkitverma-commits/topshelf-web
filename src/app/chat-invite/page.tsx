import type { Metadata } from "next";
import { ChatInvite } from "./chat-invite";

export const metadata: Metadata = {
  title: "Chat Securely invite",
  description: "Accept your Chat Securely invitation in TopShelf for Mac.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ChatInvitePage() {
  return <ChatInvite />;
}
