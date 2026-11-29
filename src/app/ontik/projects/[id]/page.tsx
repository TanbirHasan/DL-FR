import { OntikScreen } from "@/components/ontik/screen";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OntikScreen view="project" id={id} />;
}
