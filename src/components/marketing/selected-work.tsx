import { ProjectGrid } from "@/components/marketing/project-grid";
import { ButtonLink } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/section";
import { getFeaturedProjects } from "@/lib/queries/projects";

/** Featured projects. Renders nothing until at least one project is featured. */
export async function SelectedWork() {
  const projects = await getFeaturedProjects();
  if (projects.length === 0) return null;

  return (
    <Section
      id="work"
      label="// Selected work"
      title="Real projects for real businesses."
      intro="A few things I've designed, built, and launched, and what they did for the people who use them."
    >
      <ProjectGrid projects={projects} />
      <div className="mt-10 flex justify-center sm:justify-start">
        <ButtonLink href="/work" variant="secondary">
          See all work
          <ArrowRightIcon className="size-4" />
        </ButtonLink>
      </div>
    </Section>
  );
}
