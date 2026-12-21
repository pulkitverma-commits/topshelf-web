export type MacApp = {
  id: string;
  name: string;
  filename: string;
  category: string;
  tint: string;
  summary: string;
  description: string;
  features: { title: string; description: string }[];
  firstUse: string;
};

export const macApps: MacApp[] = [
  {
    id: "colory",
    name: "Colory",
    filename: "Colory",
    category: "Design",
    tint: "#eee7fb",
    summary: "Pick screen colors and build reusable palettes.",
    description: "Capture colors from your screen, save them to palettes, and copy them in the format your design or code needs.",
    features: [
      { title: "Pick and organize", description: "Collect several colors at once, move swatches between palettes, and keep favorites in a desktop color dock." },
      { title: "Save your work", description: "Take palette snapshots and copy a swatch as HEX, RGB, or one of your own formats." },
      { title: "Check contrast", description: "Compare foreground and background colors and adjust them to improve text readability." },
    ],
    firstUse: "Create a palette, then choose Pick color. Colory can request Accessibility access if you enable pasting directly into another app.",
  },
  {
    id: "duplicate-finder",
    name: "Duplicate Finder",
    filename: "Duplicate-Finder",
    category: "Files",
    tint: "#eee6f2",
    summary: "Find identical files and choose which copies to keep.",
    description: "Scan the folders you choose for identical files. Review each group and keep the copies that belong there before moving extras to Trash.",
    features: [
      { title: "Choose your folders", description: "Scan one folder or compare several folders in a single pass." },
      { title: "Review each group", description: "See duplicate files together with their names, locations, and sizes before choosing which to keep." },
      { title: "Move extras to Trash", description: "Confirm the selected copies and review the space they take up before moving them to Trash." },
    ],
    firstUse: "Choose at least one folder and start a scan. Work through the results and confirm before moving anything to Trash.",
  },
  {
    id: "macawake",
    name: "MacAwake",
    filename: "MacAwake",
    category: "System",
    tint: "#f9edcf",
    summary: "Keep your Mac awake for as long as you need.",
    description: "Temporarily prevent idle sleep on your Mac during a presentation, download, or long-running task.",
    features: [
      { title: "Pick a duration", description: "Start a timed session or keep your Mac awake until you end the session yourself." },
      { title: "See when it ends", description: "Check the countdown at a glance and end an awake session whenever you finish." },
      { title: "Control it from the menu bar", description: "Start or end a session with the optional menu bar toggle, even with the app window closed." },
    ],
    firstUse: "Choose a duration, then turn on Keep awake. The session ends automatically at the selected time.",
  },
  {
    id: "mappy",
    name: "Mappy",
    filename: "Mappy",
    category: "Design",
    tint: "#e2f2e9",
    summary: "Turn a place into a map poster or wallpaper.",
    description: "Turn a place into a custom map poster or wallpaper. Choose a palette and layout, then export a PNG, vector PDF, or SVG.",
    features: [
      { title: "Find your place", description: "Search a city, use coordinates, or move the map to frame the area you want." },
      { title: "Make it yours", description: "Choose colors, typography, labels, and a layout for a poster or wallpaper." },
      { title: "Export or keep editing", description: "Export a PNG, SVG, or vector PDF, or save an editable project to open again later." },
    ],
    firstUse: "Search for a place, choose a palette, and export the finished map. You can also open the editor in your browser.",
  },
  {
    id: "mirror",
    name: "Mirror",
    filename: "Mirror",
    category: "Meetings",
    tint: "#e4edf4",
    summary: "Check your camera before the next video call.",
    description: "Check your camera, lighting, and framing in a quick preview before joining a meeting.",
    features: [
      { title: "Preview your camera", description: "Start the feed with one click and flip it to see a mirrored view." },
      { title: "Float the preview", description: "Move a floating preview wherever you need it and choose a shape that fits your desktop." },
      { title: "Open from the menu bar", description: "Turn on a menu bar icon for quick access and choose the icon that appears there." },
    ],
    firstUse: "Click Start camera and grant camera access in the macOS prompt. You can stop the preview from the app at any time.",
  },
  {
    id: "topscreen",
    name: "TopScreen",
    filename: "TopScreen",
    category: "Personalization",
    tint: "#e0edf9",
    summary: "Set desktop wallpapers that change throughout the day.",
    description: "Make a time-aware wallpaper sequence from your own photos. Set when your desktop switches from morning to evening, or shuffle by time of day.",
    features: [
      { title: "Use your own photos", description: "Add photos for a single wallpaper, a daylight sequence, or a shuffled collection." },
      { title: "Set your schedule", description: "Adjust the daylight schedule to match when you want your wallpaper to change." },
      { title: "Choose image resolution", description: "Use the original photos or set a 2560 px or 1920 px limit for the wallpapers applied to your displays." },
    ],
    firstUse: "Add photos, select a playback mode, and click Apply to displays. Keep TopScreen running to switch wallpapers automatically.",
  },
  {
    id: "typing-sounds",
    name: "Typing Sounds",
    filename: "Typing-Sounds",
    category: "Personalization",
    tint: "#e8e6fb",
    summary: "Give your keyboard a typewriter, piano, or mechanical sound.",
    description: "Give your keystrokes a sound you enjoy. Preview the available packs, tune the volume, and choose which apps stay quiet.",
    features: [
      { title: "Choose a sound", description: "Try Typewriter, Piano, Mechanical, and Soft keys before turning the sound on." },
      { title: "Set the volume", description: "Adjust the sound level independently from the sound pack." },
      { title: "Exclude apps", description: "Skip sound in apps you add to your exclusions, such as meeting or recording tools." },
    ],
    firstUse: "Preview a pack, then turn on Play while typing. macOS asks for Input Monitoring permission so Typing Sounds can react to key presses.",
  },
  {
    id: "unmeet",
    name: "UnMeet",
    filename: "UnMeet",
    category: "Meetings",
    tint: "#fae8dd",
    summary: "See your next meeting before it starts and join in one click.",
    description: "See your upcoming meetings, get full-screen reminders, and join using the link from your calendar event. You can also set reminders of your own.",
    features: [
      { title: "See what’s next", description: "Review today’s calendar in the app or from the optional menu bar agenda." },
      { title: "Set the lead time", description: "Preview the full-screen alert, pick a sound, and choose how early you want it to appear." },
      { title: "Join or set a reminder", description: "Open the event’s meeting link from the alert, or create a custom reminder without adding a calendar event." },
    ],
    firstUse: "Connect Calendar through the macOS prompt, then turn on Full-screen meeting alerts. Custom reminders can be added without a calendar.",
  },
  {
    id: "unpdf",
    name: "UnPDF",
    filename: "UnPDF",
    category: "Files",
    tint: "#f9e2e8",
    summary: "Compress PDFs and folders of PDFs locally on your Mac.",
    description: "Shrink PDFs for uploads, attachments, and storage. Drop in one file or a batch of folders and choose the quality that fits.",
    features: [
      { title: "Batch compression", description: "Drop multiple PDFs or folders at once to process PDFs in their subfolders too." },
      { title: "Control the quality", description: "Choose a compression level to balance file size and image quality, and see the sizes before and after." },
      { title: "Keep password protection", description: "Unlock a protected PDF with its existing password and compress eligible files while retaining their protection." },
    ],
    firstUse: "Drop a PDF or folder into UnPDF and choose a save destination. The app writes compressed copies and keeps the original documents.",
  },
];

export const macAppRequirements = "macOS 14 or later · Apple silicon and Intel";

export function macAppDownload(app: MacApp) {
  return `/downloads/${app.filename}-0.1.0-Mac-Preview.dmg`;
}
