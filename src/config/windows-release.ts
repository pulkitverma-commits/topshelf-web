const version = "1.2.8";
const repository = "https://github.com/pulkitverma-commits/topshelf-web";
const tag = `windows-preview-${version}`;
const releasePage = `${repository}/releases/tag/${tag}`;
const assetBase = `${repository}/releases/download/${tag}`;

export const windowsRelease = {
  version,
  build: "569da06",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: `${assetBase}/TopShelf-Windows-${version}-x64-Setup.exe`,
      sha256: "f1f6af628a40b4d90107a70332dfec7bf2b500da2c8aecab15ced983f837247f",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: `${assetBase}/TopShelf-Windows-${version}-arm64-Setup.exe`,
      sha256: "ae285e860f3b5626979cf08d2cd6266eb67005784ed4ea3489f01c5d6f312b3e",
    },
  ],
} as const;
