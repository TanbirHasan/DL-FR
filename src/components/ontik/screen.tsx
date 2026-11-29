"use client";

import { isAxiosError } from "axios";
import { LockKeyhole, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractErrorMessage } from "@/lib/api/client";
import { useWorkspaceQuery } from "./data";
import { EmptyState, Page, PageHeader, PageSkeleton } from "./ds";
import { Nourin } from "./views/nourin";
import { People, PersonDetail } from "./views/people";
import { Process } from "./views/process";
import { ProjectDetail } from "./views/project-detail";
import { Projects } from "./views/projects";
import { Timeline } from "./views/timeline";
import { Today } from "./views/today";

type View = "today" | "people" | "person" | "nourin" | "projects" | "project" | "process" | "timeline";
const titles: Record<View, string> = {
  today: "Today", people: "People", person: "Person", nourin: "Nourin",
  projects: "Projects", project: "Project", process: "QA process flow", timeline: "Timeline",
};

export function OntikScreen({ view, id }: { view: View; id?: string }) {
  const query = useWorkspaceQuery();
  const data = query.data;

  if (query.isError) {
    const forbidden = isAxiosError(query.error) && query.error.response?.status === 403;
    return (
      <Page>
        <PageHeader title={titles[view]} />
        <div role="alert">
          <EmptyState
            icon={forbidden ? LockKeyhole : TriangleAlert}
            title={forbidden ? "This section is private" : "Could not load Ontik"}
            message={forbidden ? "Ontik is available to the workspace owner only." : extractErrorMessage(query.error, "Check your connection and try again.")}
            action={forbidden ? undefined : <Button variant="outline" size="lg" onClick={() => query.refetch()}>Try again</Button>}
          />
        </div>
      </Page>
    );
  }
  if (!data) return <PageSkeleton stats={view === "today" ? 4 : 0} cards={view === "today" ? 4 : 4} />;

  switch (view) {
    case "today": return <Today data={data} />;
    case "people": return <People data={data} />;
    case "person": return <PersonDetail data={data} id={id} />;
    case "nourin": return <Nourin data={data} />;
    case "projects": return <Projects data={data} />;
    case "project": return <ProjectDetail data={data} id={id} />;
    case "process": return <Process data={data} />;
    case "timeline": return <Timeline data={data} />;
  }
}
