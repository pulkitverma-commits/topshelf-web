const version = "1.2.6";
const repository = "https://github.com/pulkitverma-commits/topshelf-web";
const tag = `windows-preview-${version}`;
const releasePage = `${repository}/releases/tag/${tag}`;
const assetBase = `${repository}/releases/download/${tag}`;

export const windowsRelease = {
  version,
  build: "1526994",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: `${assetBase}/TopShelf-Windows-${version}-x64-Setup.exe`,
      sha256: "7370faff1b156b7fbe3a94bf3dfded0c2d9d35682546e5ae9d7d1d1e7ab1f2c8",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: `${assetBase}/TopShelf-Windows-${version}-arm64-Setup.exe`,
      sha256: "5f3cf541aab7fb187a9303b7e939f42a28616cad6da5d3e1af465b9160fa99ec",
    },
  ],
} as const;
