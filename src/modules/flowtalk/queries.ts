import { queryOptions } from "@tanstack/react-query";
import { adminData } from "./functions";
export const adminOptions = queryOptions({
  queryKey: ["flowtalk-admin"],
  queryFn: () => adminData(),
  staleTime: 1500,
  refetchInterval: 2000,
});
