import type { ListFilter, ListQuery } from "@/types/shared";
import { SearchBar } from "./SearchBar";

/**
 * A list's own filters when the API can't search it (audit log, activity,
 * ledger): the same card as the search bar, with filters only. Each change
 * goes in the address, so the view can be shared.
 */
export function ListFilters({ pathname, query, filters }: { pathname: string; query: ListQuery; filters: ListFilter[] }) {
  return <SearchBar pathname={pathname} query={query} searchLabel={null} filters={filters} />;
}
