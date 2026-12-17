import { notFound } from "next/navigation";

/** Any store URL no route matches (/ar/whatever): the store's not-found page, with a real 404. */
export default function UnknownPage() {
  notFound();
}
