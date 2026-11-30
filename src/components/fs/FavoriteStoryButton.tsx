import { useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFsUi } from "./FsUiContext";
import { useWallet } from "@/lib/use-wallet";
import { FAVORITE_COST, canAffordFavorite } from "@/lib/favorites";
import { favoriteStoryFn, isFavoriteFn, unfavoriteStoryFn } from "@/lib/favorites.functions";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export function FavoriteStoryButton({ storyId }: { storyId: string }) {
  const { user, openSignIn } = useFsUi();
  const { balance } = useWallet();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const check = useServerFn(isFavoriteFn);
  const fav = useServerFn(favoriteStoryFn);
  const unfav = useServerFn(unfavoriteStoryFn);
  const key = ["storyFavorite", storyId, user?.id ?? "anon"];
  const { data: isFav = false } = useQuery({
    queryKey: key,
    queryFn: () => check({ data: { storyId } }),
    enabled: !!user,
  });
  const done = () => {
    qc.invalidateQueries({ queryKey: ["storyFavorite", storyId] });
    qc.invalidateQueries({ queryKey: ["wallet"] });
    qc.invalidateQueries({ queryKey: ["profile-hub"] });
  };
  const add = useMutation({
    mutationFn: () => fav({ data: { storyId } }),
    onSuccess: () => { done(); setOpen(false); toast.success(`favorited · −${FAVORITE_COST}★`); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not favorite"),
  });
  const remove = useMutation({
    mutationFn: () => unfav({ data: { storyId } }),
    onSuccess: () => { done(); setOpen(false); },
  });
  const affordable = canAffordFavorite(balance);

  return (
    <>
      <button
        onClick={() => (user ? setOpen(true) : openSignIn())}
        className={cn(
          "p-1.5 rounded-full hover:bg-foreground/5 transition-colors",
          isFav ? "text-accent" : "text-foreground/60 hover:text-foreground",
        )}
        aria-label={isFav ? "favorited story" : "favorite story"}
        aria-pressed={isFav}
      >
        <Heart className={cn("size-4", isFav && "fill-current")} />
      </button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isFav ? "Remove from favorites?" : "Favorite this story?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {isFav
                ? "You'll stop following it. The 100★ you spent isn't refunded."
                : `Follow every new drop. Costs ${FAVORITE_COST}★ · you have ${balance.toLocaleString()}★.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {isFav ? (
              <AlertDialogAction onClick={(e) => { e.preventDefault(); remove.mutate(); }} disabled={remove.isPending}>
                Remove
              </AlertDialogAction>
            ) : (
              <AlertDialogAction onClick={(e) => { e.preventDefault(); add.mutate(); }} disabled={!affordable || add.isPending}>
                {affordable ? `Favorite · ${FAVORITE_COST}★` : `Need ${FAVORITE_COST}★`}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
