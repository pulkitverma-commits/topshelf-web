export const appCategories = [
  { id: "productivity", name: "Productivity", fill: "#ecebff", ink: "#4d40ba" },
  { id: "intelligence", name: "Intelligence", fill: "#ffe8db", ink: "#a43f28" },
  { id: "finance", name: "Finance", fill: "#e0f5e9", ink: "#166947" },
  { id: "commerce", name: "Sales & Commerce", fill: "#fff0cf", ink: "#82520a" },
  { id: "communication", name: "Communication", fill: "#e5f0ff", ink: "#2457a5" },
  { id: "design", name: "Files & Design", fill: "#f9e7f3", ink: "#8e386d" },
  { id: "developer", name: "Developer Tools", fill: "#e5edf2", ink: "#355e71" },
  { id: "automation", name: "Automation", fill: "#def3f1", ink: "#246b62" },
  { id: "travel", name: "Travel & Field Work", fill: "#f6ecdd", ink: "#80512a" },
] as const;

export type AppCategory = (typeof appCategories)[number]["id"];

type AppIdea = [name: string, description: string, searchTerms?: string];

const ideas = {
  productivity: [
    ["Notion", "Jump to recent pages and save a clipboard snippet to a database.", "notes wiki"],
    ["Linear", "Triage assigned issues and create a ticket from the current selection.", "tasks issues"],
    ["Todoist", "Check what’s due today and add a task with a natural-language due date.", "tasks reminders"],
    ["Google Calendar", "See your next meeting, check its agenda, and join from the island.", "gcal meetings"],
    ["Outlook Calendar", "Check your Microsoft 365 schedule and join the next event.", "microsoft meetings"],
    ["Asana", "Review assigned tasks and update the status of an active project."],
    ["ClickUp", "Start a time entry and see the tasks scheduled for today."],
    ["Trello", "Move a card to its next list and see which cards are due today."],
    ["Things 3", "Capture tasks from the clipboard and open the Today list.", "cultured code tasks mac"],
    ["Reclaim.ai", "See protected focus time and open a habit’s next scheduled block.", "calendar scheduling"],
    ["Microsoft To Do", "Capture a task and check off items from My Day.", "microsoft tasks"],
  ],
  intelligence: [
    ["Claude", "Summarize selected text, compare drafts, or turn notes into action items.", "anthropic ai llm"],
    ["ChatGPT", "Ask a question about a shelf file or rewrite text from the clipboard.", "openai ai llm"],
    ["Gemini", "Ask questions about a document and draft follow-ups from meeting notes.", "google ai llm"],
    ["Perplexity", "Research a question and save cited sources to the File Shelf.", "research ai"],
    ["Microsoft Copilot", "Draft a reply from selected text and turn notes into a meeting agenda.", "microsoft ai"],
    ["Ollama", "Summarize text or extract action items using a model running locally.", "local ai llm"],
    ["DeepL", "Translate selected text and copy the translation back into your work.", "translation languages"],
    ["ElevenLabs", "Preview narration from a script and save the audio to the File Shelf.", "voice audio ai"],
  ],
  finance: [
    ["Zoho Books", "Review overdue invoices, check payment status, and draft an invoice from a customer record.", "accounting billing india"],
    ["Stripe", "See recent payments and payouts, and jump straight to a dispute.", "payments revenue checkout"],
    ["QuickBooks", "Review outstanding invoices and spot transactions awaiting categorization.", "accounting intuit"],
    ["Xero", "Check cash flow and see which customers still owe you.", "accounting invoices"],
    ["Razorpay", "Monitor payments, settlements, and refunds.", "payments india"],
    ["PayPal", "Review recent payments and check dispute or refund status."],
    ["Wise Business", "Track international transfers and see their latest status.", "payments fx"],
    ["FreshBooks", "Check invoice reminders and capture time for a client.", "accounting billing"],
    ["Zoho Expense", "Send a receipt from the File Shelf and track reimbursement approvals.", "expense accounting"],
  ],
  commerce: [
    ["Shopify", "See new orders, fulfillment status, and low-stock products.", "ecommerce store"],
    ["WooCommerce", "Check store orders that need attention and open a product to update inventory.", "wordpress ecommerce"],
    ["HubSpot", "Look up a contact and see the next action on a deal.", "crm sales"],
    ["Zoho CRM", "See new leads and log follow-up notes against a deal.", "crm sales"],
    ["Salesforce", "Review open opportunities and check upcoming follow-ups.", "crm sales"],
    ["Amazon Seller Central", "Track orders and inventory alerts for products you sell on Amazon.", "marketplace ecommerce"],
    ["Shiprocket", "Track shipments and see orders awaiting pickup.", "shipping india"],
    ["BigCommerce", "Review new orders and catch products that are running low.", "ecommerce store"],
  ],
  communication: [
    ["Slack", "Open mentions, switch to a channel, and set your availability.", "chat messaging"],
    ["Microsoft Teams", "See upcoming calls and open the conversation behind a mention.", "chat meetings"],
    ["Gmail", "Scan recent unread mail by account and open the selected conversation.", "email google"],
    ["Discord", "Jump to a direct message or open a server mention.", "chat messaging"],
    ["Zoom", "Join your next scheduled meeting and find the recording afterward.", "video meetings"],
    ["Google Meet", "Join a scheduled meeting and copy its invitation link.", "video meetings google"],
    ["WhatsApp Business", "Review assigned customer conversations in a connected business inbox.", "messaging meta"],
    ["Freshdesk", "Scan new support tickets and open the highest-priority request.", "support tickets"],
    ["Intercom", "See unassigned conversations and open the customer’s thread.", "support inbox"],
  ],
  design: [
    ["Google Drive", "Find recent documents and send a shelf file to a selected folder.", "cloud files google"],
    ["OneDrive", "Search your recent files and save a shelf file into a Microsoft 365 folder.", "cloud files microsoft"],
    ["Dropbox", "Find recently edited files and create a share link.", "cloud storage"],
    ["Box", "Open a shared folder and check comments on recent files.", "cloud storage"],
    ["Figma", "Jump to recently edited designs and open unresolved comments.", "design prototypes"],
    ["Canva", "Find a recent design and save its export to the File Shelf.", "design graphics"],
    ["Adobe Acrobat", "Open a PDF from the shelf and check its review status.", "pdf documents"],
    ["DocuSign", "Check which documents still need signatures and open the active envelope.", "esignature documents"],
    ["Airtable", "Look up a record and create a new one from shelf data.", "database spreadsheet"],
  ],
  developer: [
    ["GitHub", "See reviews requested from you and check the latest workflow runs.", "pull requests ci"],
    ["GitLab", "Open merge requests and check pipeline status.", "git ci builds"],
    ["Vercel", "Open a preview deployment and check whether the production build passed.", "deployments hosting"],
    ["Supabase", "Jump to a project and review recent service incidents or function errors.", "database postgres"],
    ["Sentry", "Review new regressions and jump to their stack traces.", "errors monitoring"],
    ["Datadog", "See triggered monitors and open the corresponding dashboard.", "observability monitoring"],
    ["Jira", "Check the issues assigned to you and move one to the next stage.", "atlassian tickets"],
    ["PagerDuty", "See who’s on call and open an active incident.", "on-call monitoring"],
    ["Cloudflare", "Check site traffic and see recent security events.", "dns hosting"],
  ],
  automation: [
    ["Zapier", "Run an approved workflow with data from your File Shelf.", "zaps integrations"],
    ["Make", "Start a scenario and check the result of its last run.", "integromat workflows"],
    ["n8n", "Trigger an approved workflow and review its latest execution.", "workflows self-hosted"],
    ["Power Automate", "Trigger a Microsoft flow and check pending approvals.", "microsoft workflows"],
    ["IFTTT", "Run an applet from the island and see its recent activity.", "workflows smart home"],
  ],
  travel: [
    ["Google Maps", "Open directions to the address in your next calendar event.", "navigation travel"],
    ["Google Flights", "Keep a shortlist of flights and reopen a saved search.", "travel flights"],
    ["FlightAware", "Track a saved flight’s departure, arrival, and delay status.", "travel flights"],
    ["ArcGIS", "Open a saved map and jump to a field location.", "esri maps gis"],
    ["Zoho FSM", "See today’s service visits and open the next work order.", "field service dispatch"],
  ],
} satisfies Record<AppCategory, AppIdea[]>;

export const appIdeas = appCategories.flatMap(({ id: category }) =>
  (ideas[category] as AppIdea[]).map(([name, description, searchTerms = ""]) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
    name, category, description, searchTerms,
  })),
);

export const featuredApps = [
  { id: "zoho-books", line: "Know what’s due" },
  { id: "stripe", line: "Keep tabs on payments" },
  { id: "claude", line: "Work with selected text" },
] as const;

export const appPrice = {
  amount: 19,
  currency: "USD",
} as const;

export const appPriceLabel = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: appPrice.currency,
  maximumFractionDigits: 0,
}).format(appPrice.amount);
