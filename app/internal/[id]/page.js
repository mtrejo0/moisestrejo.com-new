import { notFound, redirect } from "next/navigation";
import internalApps from "../../../public/information/internalApps.json";

export default function Page({ params }) {
  const app = internalApps.find(
    (item) => item.id.toLowerCase() === params.id.toLowerCase(),
  );

  if (!app) {
    notFound();
  }

  redirect(`/${app.id}`);
}
