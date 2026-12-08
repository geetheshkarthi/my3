import { createFileRoute, notFound } from "@tanstack/react-router";
import { ServiceStory } from "@/components/services/ServiceStory";
import { divisions } from "@/content/site";

export const Route = createFileRoute("/services_/$slug")({
  loader: ({ params }) => {
    const service = divisions.find((d) => d.slug === params.slug);
    if (!service) throw notFound();
    return { service };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.service.title} | My3 Digital` },
          { name: "description", content: loaderData.service.heading },
          { property: "og:title", content: `${loaderData.service.title} | My3 Digital` },
          { property: "og:description", content: loaderData.service.heading },
        ]
      : [],
  }),
  component: ServicePage,
});

function ServicePage() {
  const { service } = Route.useLoaderData();
  return <ServiceStory key={service.slug} service={service} />;
}
