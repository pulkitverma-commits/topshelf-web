const version = "1.2.2";
const repository = "https://github.com/pulkitverma-commits/topshelf-web";
const tag = `windows-preview-${version}`;
const releasePage = `${repository}/releases/tag/${tag}`;
const assetBase = `${repository}/releases/download/${tag}`;

export const windowsRelease = {
  version,
  build: "da143d4",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: `${assetBase}/TopShelf-Windows-${version}-x64-Setup.exe`,
      sha256: "0fd27a03a42f762b216ce405f154f42282a820512f04688a7c39810cf065e7f1",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: `${assetBase}/TopShelf-Windows-${version}-arm64-Setup.exe`,
      sha256: "4faf69ae54cd2e8585dc10fe9cd1576bb7098e16f4f040a6764000faad623a5c",
    },
  ],
} as const;
