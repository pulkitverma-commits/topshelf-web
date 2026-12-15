import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { PageHead, Prose, Subpage } from "@/components/site/subpage";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How TopShelf stores app data on your Mac and handles the online features you choose to use.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const mail = `mailto:${siteConfig.email}`;
  return (
    <Subpage crumbs={[{ name: "Privacy", path: "/privacy" }]}>
      <PageHead kicker="Last updated 15 December 2026" title={<>Privacy <b>policy.</b></>} lead={`${siteConfig.company} makes TopShelf. This policy explains what the TopShelf app for Mac and this website do with data. Most app data stays on your Mac.`} />
      <Prose>
        <h2>The short version</h2>
        <ul>
          <li>You can use TopShelf without signing up. Connected features ask for the sign-in they need when you set them up.</li>
          <li>No analytics, telemetry or crash reporting in the app.</li>
          <li>Permissions are asked for only when you turn on a feature that needs them.</li>
        </ul>

        <h2>What stays on your Mac</h2>
        <p>Clipboard history, Shelf copies, notes, break statistics and wellness history are stored on your Mac by default. API keys and sign-in tokens for Cloud Save and Community are stored in the macOS Keychain.</p>

        <h2>Network requests the app makes</h2>
        <ol>
          <li><strong>Album artwork</strong> for the song that is playing in Apple Music or Spotify.</li>
          <li><strong>Assistant requests you start</strong>, including clipboard AI actions you pick. These go to the provider you configure (Claude, an OpenAI-compatible endpoint, or a local Ollama model), under that provider&apos;s own privacy terms. Nothing is sent until you start a request.</li>
          <li><strong>Live scores</strong>, only if you turn Live Scores on, and only for the competitions you follow.</li>
          <li><strong>Send Securely</strong> sends content you choose to OnePeek after encrypting it on your Mac.</li>
          <li><strong>iCloud sync</strong> can sync settings and quick notes through your Apple Account on builds signed for iCloud.</li>
          <li><strong>Cloud Save</strong> uploads the files you choose to the TopShelf folder in your connected Google Drive account.</li>
          <li><strong>Community</strong> uses Google sign-in and stores your account identifier, username, display name, and optional profile photo. Your profile is discoverable while you are online. The service encrypts the messages, clipboard items, and files you choose to send while they wait for delivery. Delivered content is cleared when the recipient&apos;s app acknowledges it. Expired deliveries are removed by an automatic cleanup job.</li>
          <li><strong>Device Health sync, in development builds:</strong> when you link a supported account and turn on sync, selected device readings and settings are sent to that account.</li>
        </ol>

        <h2>Features that read other apps</h2>
        <ul>
          <li><strong>Mail (Inbox):</strong> off until you turn it on. The public preview reads unread counts while Mail is running. Development builds can use the local Mail index to show the sender, subject and time of recent messages.</li>
          <li><strong>WhatsApp:</strong> only the unread count.</li>
          <li><strong>Calendar:</strong> read-only, to show your next event.</li>
          <li><strong>Clipboard:</strong> off until you turn it on. It never records passwords, password-manager copies, or anything that looks like a key, token or card number. From 1.1, one-time codes are deleted after two minutes, or you can choose never to record them.</li>
        </ul>

        <h2>This website</h2>
        <p>This website has no analytics and sets no cookies. The interactive demos run entirely in your browser and do not connect to your Mac or any macOS service. The site and the downloads are hosted by Vercel, which, like any web host, processes standard request information (such as IP address and browser type) to deliver pages and keep the service secure.</p>

        <h2>When you email us</h2>
        <p>If you email {siteConfig.email}, we use your address and message only to reply and help you, and keep them only as long as needed for that.</p>

        <h2>Children</h2>
        <p>TopShelf is not directed at children under 13, and we do not knowingly collect their information.</p>

        <h2>Changes</h2>
        <p>If this policy changes, we will update it here and change the date at the top.</p>

        <h2>Contact</h2>
        <p>
          {siteConfig.company} · <a href={mail}>{siteConfig.email}</a>
        </p>
      </Prose>
    </Subpage>
  );
}
