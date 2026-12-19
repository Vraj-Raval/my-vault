import type { SVGProps } from "react";

import { Vault } from "lucide-react";

export function AppLogo(props: SVGProps<SVGSVGElement>) {
  return <Vault aria-hidden="true" {...props} />;
}
