import { ProjectList } from "@/components/projects/project-list";
import { ProjectPageHeader } from "@/components/projects/project-page-header";
import { requireUserIdOrRedirect } from "@/lib/auth";
import { getProjects } from "@/usecases/projects";

export default async function ProjectsPage() {
  const userId = await requireUserIdOrRedirect();

  const projectList = await getProjects(userId);
  const projects = projectList.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    color: project.color,
  }));

  return (
    <div className="space-y-6 p-6">
      <ProjectPageHeader />
      <ProjectList projects={projects} />
    </div>
  );
}
