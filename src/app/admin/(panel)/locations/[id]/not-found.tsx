import { AdminErrorState } from "@/features/admin/shell/AdminErrorState";

/** This item is not there (or the id is not one): its own "not found", in its section's colour. */
export default function NotFound() {
  return <AdminErrorState variant="entity-not-found" entity="governorate" />;
}
