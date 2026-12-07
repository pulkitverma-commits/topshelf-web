const releasePage = "https://github.com/pulkitverma-commits/topshelf-web/releases/tag/windows-preview-1.2.1";
const assetBase = "https://github.com/pulkitverma-commits/topshelf-web/releases/download/windows-preview-1.2.1";

export const windowsRelease = {
  version: "1.2.1",
  build: "6988602",
  requirements: "Windows 10 and 11",
  downloadPage: "/download#windows",
  releasePage,
  installers: [
    {
      id: "x64",
      label: "Intel or AMD",
      requirements: "Windows 10 or 11",
      url: assetBase + "/TopShelf-Windows-1.2.1-x64-Setup.exe",
      sha256: "514265af30802fba24cda120b45358af197e59e890aac846be7bc293f3e936aa",
    },
    {
      id: "arm64",
      label: "Windows on Arm",
      requirements: "Windows 11 on Arm",
      url: assetBase + "/TopShelf-Windows-1.2.1-arm64-Setup.exe",
      sha256: "aa685c3cbd365d2dbfb861c8ec1d4d70e7cac371309a94fc0169c2d4135b2e2e",
    },
  ],
} as const;
