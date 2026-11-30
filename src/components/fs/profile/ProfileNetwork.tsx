import { Link } from "@tanstack/react-router";
import { UserCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sigil } from "./Sigil";
import { useFsUi } from "../FsUiContext";
import type { NetworkPerson } from "@/lib/profile-hub.server";

export function ProfileNetwork({ people, empty }: { people: NetworkPerson[]; empty: string }) {
  const { user, isFollowing, toggleFollow } = useFsUi();
  if (!people.length) return <p className="py-8 text-sm text-muted-foreground">{empty}</p>;
  return <ul className="divide-y divide-border">
    {people.map((person) => <li key={person.handle} className="flex items-center gap-3 py-3">
      <Link to="/u/$handle" params={{ handle: person.handle.replace(/^@/, "") }} className="flex min-w-0 flex-1 items-center gap-3">
        <Sigil handle={person.handle} hueClass={person.hue} accepted={0} biggestWonStake={0} size={44} />
        <span className="truncate text-sm font-medium">{person.handle}</span>
      </Link>
      {user?.handle !== person.handle && <Button size="sm" variant={isFollowing(person.handle) ? "secondary" : "outline"} onClick={() => toggleFollow(person.handle)}>
        {isFollowing(person.handle) ? <UserCheck /> : <UserPlus />}{isFollowing(person.handle) ? "Following" : "Follow"}
      </Button>}
    </li>)}
  </ul>;
}