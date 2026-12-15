const version = "1.2.7";
const repository = "https://github.com/pulkitverma-commits/topshelf-web";
const tag = `windows-preview-${version}`;
const releasePage = `${repository}/releases/tag/${tag}`;
const assetBase = `${repository}/releases/download/${tag}`;

export const windowsRelease = {
  version,
  build: "e4ae6ef",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: `${assetBase}/TopShelf-Windows-${version}-x64-Setup.exe`,
      sha256: "22252b90e0d715b36c26da4f6fbb578405cac80199e556fe135e4cac8cd5a77c",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: `${assetBase}/TopShelf-Windows-${version}-arm64-Setup.exe`,
      sha256: "3cf980b94b51b6cf7bd3b7dea9f475afd6fb899cdd22a3e7d1e8cb79df9bbd6e",
    },
  ],
} as const;
