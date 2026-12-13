import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useFsUi } from "@/components/fs/FsUiContext";
import { getArtStyleAccessFn } from "./art-styles.functions";

export function useArtStyleAccess() {
  const { user } = useFsUi();
  const getAccess = useServerFn(getArtStyleAccessFn);
  const query = useQuery({
    queryKey: ["art-style-access", user?.id ?? "guest"],
    queryFn: () => getAccess(),
    enabled: !!user,
    staleTime: 30_000,
  });
  return { isPro: !!user && query.data?.isPro === true, isLoading: !!user && query.isLoading };
}
