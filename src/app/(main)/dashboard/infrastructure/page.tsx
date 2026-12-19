import type { Metadata } from "next";

import { infrastructureGroups } from "./_components/infrastructure-data";
import { InfrastructureHeader } from "./_components/infrastructure-header";
import { ProjectEnvironments } from "./_components/project-environments";

// Import this stylesheet in any page or component that renders country flag classes.
import "@/styles/flag-icons/flags.css";

export const metadata: Metadata = {
  title: "Open Source Infrastructure Dashboard with shadcn/ui",
  description:
    "Explore an open source infrastructure dashboard with environments, server health, uptime, resource usage, and deployment status.",
  alternates: {
    canonical: "/dashboard/infrastructure",
  },
};

export default function Page() {
  return (
    <div className="flex flex-col gap-4">
      <InfrastructureHeader />
      <nav aria-label="Projects" className="vault-toolbar flex flex-wrap gap-2">
        {infrastructureGroups.map((group, i) => (
          <a
            className="flex items-center gap-3 rounded-md bg-muted px-3 py-2 text-sm hover:bg-accent hover:underline"
            key={group.name}
            href={"#project-" + i}
          >
            {group.name}
            <span className="font-mono text-primary">{group.rows.length}</span>
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-4">
        {infrastructureGroups.map((group, i) => (
          <section id={"project-" + i} key={group.name}>
            <ProjectEnvironments group={group} />
          </section>
        ))}
      </div>
    </div>
  );
}
