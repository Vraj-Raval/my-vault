import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "My Vault",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  version: packageJson.version,
  copyright: `© ${currentYear}, My Vault.`,
  meta: {
    title: "My Vault",
    description: "My Vault dashboard",
  },
};
