const version = "1.2.4";
const repository = "https://github.com/pulkitverma-commits/topshelf-web";
const tag = `windows-preview-${version}`;
const releasePage = `${repository}/releases/tag/${tag}`;
const assetBase = `${repository}/releases/download/${tag}`;

export const windowsRelease = {
  version,
  build: "2e1e299",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: `${assetBase}/TopShelf-Windows-${version}-x64-Setup.exe`,
      sha256: "5cc9a9ce93c243f80641758dfe74af2def0655edca4f9857bfd6b28b55aec69d",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: `${assetBase}/TopShelf-Windows-${version}-arm64-Setup.exe`,
      sha256: "7c3eb19c087435925a3c6f1990bc264511554837aa0bf44b6243c57da6f85775",
    },
  ],
} as const;
