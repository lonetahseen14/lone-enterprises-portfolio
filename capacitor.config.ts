import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.loneenterprises.owner",
  appName: "LONE ENTERPRISES Owner",
  webDir: "owner-app/out",
  server: {
    androidScheme: "https",
  },
};

export default config;