import { EntityNotFound } from "@/features/admin/shell/EntityNotFound";

/** This item is not there (or the id is not one): its own "not found", in its section's colour; a deleted one says when and by whom. */
export default function NotFound() {
  return <EntityNotFound entity="governorate" />;
}
