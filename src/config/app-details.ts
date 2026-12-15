interface AppDetails {
  website: string;
  workflows: string[];
  requirement?: string;
}

export const appDetails: Readonly<Partial<Record<string, AppDetails>>> = {
  "notion": {
    website: "https://www.notion.com/",
    workflows: [
      "Open a recently edited page from the island.",
      "Save a clipboard snippet into a database you select.",
    ],
  },
  "linear": {
    website: "https://linear.app/",
    workflows: [
      "Review issues assigned to you and open them in Linear.",
      "Create an issue from selected text and choose its team.",
    ],
  },
  "todoist": {
    website: "https://www.todoist.com/",
    workflows: [
      "See tasks due today and mark them complete.",
      "Add a task with a natural-language due date.",
    ],
  },
  "google-calendar": {
    website: "https://calendar.google.com/",
    workflows: [
      "See the title, start time, and agenda for your next event.",
      "Join the meeting from the island when the event has a call link.",
    ],
  },
  "outlook-calendar": {
    website: "https://www.microsoft.com/microsoft-365/outlook/outlook-for-business",
    workflows: [
      "Review the next event on your Outlook calendar.",
      "Open the event or join its Microsoft Teams meeting.",
    ],
  },
  "asana": {
    website: "https://asana.com/",
    workflows: [
      "See the tasks assigned to you across projects.",
      "Update a task’s status and reopen it in Asana when you need more context.",
    ],
  },
  "clickup": {
    website: "https://clickup.com/",
    workflows: [
      "Review tasks scheduled for today in your workspace.",
      "Start a time entry for the task you’re working on.",
    ],
  },
  "trello": {
    website: "https://trello.com/",
    workflows: [
      "Scan the due cards on a board you select.",
      "Move a card to another list without reopening the whole board.",
    ],
  },
  "things-3": {
    website: "https://culturedcode.com/things/",
    workflows: [
      "Capture a clipboard snippet as a Things task.",
      "Jump straight to the Today list.",
    ],
    requirement: "Requires Things 3 installed on your Mac.",
  },
  "reclaim-ai": {
    website: "https://reclaim.ai/",
    workflows: [
      "See which blocks are protected for focus time.",
      "Open the next scheduled slot for one of your habits.",
    ],
  },
  "microsoft-to-do": {
    website: "https://www.microsoft.com/microsoft-365/microsoft-to-do-list-app",
    workflows: [
      "Review and complete tasks in My Day.",
      "Capture a task and choose a list from your Microsoft account.",
    ],
  },
  "claude": {
    website: "https://claude.ai/",
    workflows: [
      "Summarize text you select and copy the result.",
      "Compare two drafts and review their changes.",
      "Turn notes into a list of action items.",
    ],
  },
  "chatgpt": {
    website: "https://chatgpt.com/",
    workflows: [
      "Ask a question about a file you pick from the File Shelf.",
      "Rewrite a clipboard selection and copy the result back.",
    ],
  },
  "gemini": {
    website: "https://gemini.google.com/",
    workflows: [
      "Ask about a document you select.",
      "Turn meeting notes into a follow-up draft.",
    ],
  },
  "perplexity": {
    website: "https://www.perplexity.ai/",
    workflows: [
      "Research a question from the island and review the cited sources.",
      "Save links to the File Shelf for later.",
    ],
  },
  "microsoft-copilot": {
    website: "https://copilot.microsoft.com/",
    workflows: [
      "Use selected text as the basis for a reply draft.",
      "Turn a set of notes into a meeting agenda.",
    ],
  },
  "ollama": {
    website: "https://ollama.com/",
    workflows: [
      "Choose an installed model to summarize text.",
      "Extract action items with your local Ollama server.",
    ],
    requirement: "Requires Ollama running locally with a compatible model installed.",
  },
  "deepl": {
    website: "https://www.deepl.com/",
    workflows: [
      "Translate selected text into a language you choose.",
      "Copy the translation back into the document or message you were writing.",
    ],
  },
  "elevenlabs": {
    website: "https://elevenlabs.io/",
    workflows: [
      "Generate a short narration preview from a script.",
      "Save the resulting audio to your File Shelf.",
    ],
  },
  "zoho-books": {
    website: "https://www.zoho.com/books/",
    workflows: [
      "Review which invoices are overdue and open the customer record.",
      "Look up an invoice’s payment status.",
      "Draft a new invoice from an existing customer record.",
    ],
  },
  "stripe": {
    website: "https://stripe.com/",
    workflows: [
      "Review recent payments and see whether they succeeded.",
      "Check upcoming and completed payouts.",
      "Open a dispute directly in your Stripe Dashboard.",
    ],
  },
  "quickbooks": {
    website: "https://quickbooks.intuit.com/",
    workflows: [
      "Review the balance and due date of outstanding invoices.",
      "Find transactions awaiting categorization and open them in QuickBooks.",
    ],
  },
  "xero": {
    website: "https://www.xero.com/",
    workflows: [
      "Check a cash-flow overview for your selected organization.",
      "See outstanding customer invoices and open the one you need.",
    ],
  },
  "razorpay": {
    website: "https://razorpay.com/",
    workflows: [
      "Check recent payments and settlement status.",
      "Look up a refund from its related payment.",
    ],
  },
  "paypal": {
    website: "https://www.paypal.com/",
    workflows: [
      "Look up recent payments in your account.",
      "Review the status of a refund or open an active dispute.",
    ],
  },
  "wise-business": {
    website: "https://wise.com/business/",
    workflows: [
      "See the latest status for your international transfers.",
      "Open transfer details to confirm the recipient or delivery estimate.",
    ],
  },
  "freshbooks": {
    website: "https://www.freshbooks.com/",
    workflows: [
      "Review invoices with upcoming or overdue reminders.",
      "Start a time entry against a client project.",
    ],
  },
  "zoho-expense": {
    website: "https://www.zoho.com/expense/",
    workflows: [
      "Send a receipt selected from the File Shelf to Zoho Expense.",
      "Check which reimbursement reports are waiting for approval.",
    ],
  },
  "shopify": {
    website: "https://www.shopify.com/",
    workflows: [
      "Review recent orders and items awaiting fulfillment.",
      "See which products are running low and open them in Shopify admin.",
    ],
  },
  "woocommerce": {
    website: "https://woocommerce.com/",
    workflows: [
      "See orders that are waiting for processing.",
      "Open the product record to update inventory in your store.",
    ],
  },
  "hubspot": {
    website: "https://www.hubspot.com/",
    workflows: [
      "Look up a contact by name or company.",
      "See the next task for an open deal and open its record.",
    ],
  },
  "zoho-crm": {
    website: "https://www.zoho.com/crm/",
    workflows: [
      "Review recently assigned leads and open their details.",
      "Add a follow-up note to an existing deal.",
    ],
  },
  "salesforce": {
    website: "https://www.salesforce.com/",
    workflows: [
      "Review open opportunities assigned to you.",
      "Check which follow-up tasks are scheduled next.",
    ],
  },
  "amazon-seller-central": {
    website: "https://sell.amazon.com/",
    workflows: [
      "Check the latest orders for your seller account.",
      "Review low-stock alerts for your listings.",
    ],
  },
  "shiprocket": {
    website: "https://www.shiprocket.in/",
    workflows: [
      "Find the latest tracking event for a shipment.",
      "Review orders waiting for pickup.",
    ],
  },
  "bigcommerce": {
    website: "https://www.bigcommerce.com/",
    workflows: [
      "See new orders that need your attention.",
      "Review low-stock products and open them in the store control panel.",
    ],
  },
  "slack": {
    website: "https://slack.com/",
    workflows: [
      "Open a channel or jump to the message that mentioned you.",
      "Set your availability without switching to the Slack window.",
    ],
  },
  "microsoft-teams": {
    website: "https://www.microsoft.com/microsoft-teams/group-chat-software",
    workflows: [
      "See the next call on your Teams schedule.",
      "Open the conversation that mentioned you.",
    ],
  },
  "gmail": {
    website: "https://mail.google.com/",
    workflows: [
      "Review recent unread messages for the account you select.",
      "Open the selected email thread in Gmail.",
    ],
  },
  "discord": {
    website: "https://discord.com/",
    workflows: [
      "Jump to a recent direct message.",
      "Open the channel or thread for a server mention.",
    ],
  },
  "zoom": {
    website: "https://www.zoom.com/",
    workflows: [
      "Join your next scheduled Zoom call.",
      "Find the cloud recording after it becomes available.",
    ],
  },
  "google-meet": {
    website: "https://meet.google.com/",
    workflows: [
      "Join a scheduled meeting from the island.",
      "Copy the invitation link for the meeting you select.",
    ],
  },
  "whatsapp-business": {
    website: "https://business.whatsapp.com/",
    workflows: [
      "Review customer threads assigned to you in a connected business inbox.",
      "Open a selected conversation to review the full thread.",
    ],
    requirement: "Requires a connected WhatsApp Business account with business inbox access.",
  },
  "freshdesk": {
    website: "https://www.freshworks.com/freshdesk/",
    workflows: [
      "Review new tickets in your support queue.",
      "Open the highest-priority request in Freshdesk.",
    ],
  },
  "intercom": {
    website: "https://www.intercom.com/",
    workflows: [
      "See which incoming conversations remain unassigned.",
      "Open a customer thread with its conversation history.",
    ],
  },
  "google-drive": {
    website: "https://drive.google.com/",
    workflows: [
      "Find a recently used document in your Drive.",
      "Send a file from the TopShelf File Shelf to a folder you select.",
    ],
  },
  "onedrive": {
    website: "https://www.microsoft.com/microsoft-365/onedrive/online-cloud-storage",
    workflows: [
      "Look up recent OneDrive files and open them.",
      "Save a shelf file into a Microsoft 365 folder you select.",
    ],
  },
  "dropbox": {
    website: "https://www.dropbox.com/",
    workflows: [
      "Find a file you edited recently.",
      "Create a share link using the permissions available to your account.",
    ],
  },
  "box": {
    website: "https://www.box.com/",
    workflows: [
      "Open folders shared with your account.",
      "Review recent file comments and jump to the discussion.",
    ],
  },
  "figma": {
    website: "https://www.figma.com/",
    workflows: [
      "Jump to designs you edited recently.",
      "Open unresolved review comments in the relevant file.",
    ],
  },
  "canva": {
    website: "https://www.canva.com/",
    workflows: [
      "Open a recent design in your Canva workspace.",
      "Save an available design export to the TopShelf File Shelf.",
    ],
  },
  "adobe-acrobat": {
    website: "https://www.adobe.com/acrobat.html",
    workflows: [
      "Open a shelf PDF in Acrobat.",
      "See the review status of PDFs shared for feedback.",
    ],
  },
  "docusign": {
    website: "https://www.docusign.com/",
    workflows: [
      "Review envelopes that are waiting for signatures.",
      "Open an active envelope to see who needs to sign.",
    ],
  },
  "airtable": {
    website: "https://www.airtable.com/",
    workflows: [
      "Look up a record in a base you choose.",
      "Create a record with data selected from the File Shelf.",
    ],
  },
  "github": {
    website: "https://github.com/",
    workflows: [
      "Review pull requests awaiting your feedback.",
      "See the outcome of recent Actions workflow runs.",
    ],
  },
  "gitlab": {
    website: "https://about.gitlab.com/",
    workflows: [
      "Open merge requests that need attention.",
      "Check the latest pipeline status for a project.",
    ],
  },
  "vercel": {
    website: "https://vercel.com/",
    workflows: [
      "Open recent preview deployments from a project you choose.",
      "Check whether the latest production build passed.",
    ],
  },
  "supabase": {
    website: "https://supabase.com/",
    workflows: [
      "Jump to a project you have access to.",
      "Review recent function errors or service incidents.",
    ],
  },
  "sentry": {
    website: "https://sentry.io/",
    workflows: [
      "Review new regressions from a project you follow.",
      "Open the stack trace for a selected issue.",
    ],
  },
  "datadog": {
    website: "https://www.datadoghq.com/",
    workflows: [
      "See monitors that have triggered.",
      "Open the dashboard associated with a monitor.",
    ],
  },
  "jira": {
    website: "https://www.atlassian.com/software/jira",
    workflows: [
      "Check the issues assigned to you.",
      "Move a selected issue to the next available workflow stage.",
    ],
  },
  "pagerduty": {
    website: "https://www.pagerduty.com/",
    workflows: [
      "See who is currently on call for a service.",
      "Open an active incident and review its status.",
    ],
  },
  "cloudflare": {
    website: "https://www.cloudflare.com/",
    workflows: [
      "Check traffic for a zone you select.",
      "Open recent security events for that zone.",
    ],
  },
  "zapier": {
    website: "https://zapier.com/",
    workflows: [
      "Choose an approved Zap to run from the island.",
      "Pass selected File Shelf data as input after reviewing what will be sent.",
    ],
  },
  "make": {
    website: "https://www.make.com/",
    workflows: [
      "Start a scenario you’ve approved.",
      "See the result of that scenario’s most recent run.",
    ],
  },
  "n8n": {
    website: "https://n8n.io/",
    workflows: [
      "Trigger an approved workflow on your n8n instance.",
      "Inspect the latest execution status in TopShelf.",
    ],
  },
  "power-automate": {
    website: "https://www.microsoft.com/power-platform/products/power-automate",
    workflows: [
      "Trigger a flow available to your Microsoft account.",
      "Review approvals waiting for your response.",
    ],
  },
  "ifttt": {
    website: "https://ifttt.com/",
    workflows: [
      "Run a supported applet from the island.",
      "Check its recent run activity.",
    ],
  },
  "google-maps": {
    website: "https://maps.google.com/",
    workflows: [
      "Use the address attached to your upcoming calendar event.",
      "Open directions in Google Maps after confirming the destination.",
    ],
    requirement: "Requires access to the calendar you want to use for addresses.",
  },
  "google-flights": {
    website: "https://www.google.com/travel/flights",
    workflows: [
      "Save chosen flight searches into a shortlist in TopShelf.",
      "Reopen a saved search in Google Flights to check current options.",
    ],
  },
  "flightaware": {
    website: "https://www.flightaware.com/",
    workflows: [
      "Save a flight number you want to follow.",
      "Check the latest departure, arrival, and delay status.",
    ],
  },
  "arcgis": {
    website: "https://www.arcgis.com/",
    workflows: [
      "Open a saved map from your organization.",
      "Jump to a saved field location in the map.",
    ],
  },
  "zoho-fsm": {
    website: "https://www.zoho.com/fsm/",
    workflows: [
      "Review the service visits assigned to you today.",
      "Open the next visit’s work order and check its status.",
    ],
  },
};
