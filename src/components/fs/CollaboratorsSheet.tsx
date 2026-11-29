import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Share2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import {
  inviteCollaboratorsFn,
  listCollaboratorsFn,
  removeCollaboratorFn,
  revokeInvitationFn,
  updateCollaboratorRoleFn,
  type CollabRole,
} from "@/lib/collaborators.functions";
import { ROLE_LABEL, shareInviteLink } from "@/lib/invite-link";

const ROLES: CollabRole[] = ["co_author", "editor", "viewer"];

export function CollaboratorsButton({ storyId, storyTitle }: { storyId: string; storyTitle: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ring-1 ring-foreground/15 text-[11px] lowercase text-foreground/70 hover:text-foreground hover:ring-foreground/40 transition-colors"
      >
        <Users className="size-3" /> collaborators
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
          {open && <CollaboratorsPanel storyId={storyId} storyTitle={storyTitle} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function CollaboratorsPanel({ storyId, storyTitle }: { storyId: string; storyTitle: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listCollaboratorsFn);
  const invite = useServerFn(inviteCollaboratorsFn);
  const revoke = useServerFn(revokeInvitationFn);
  const setRole = useServerFn(updateCollaboratorRoleFn);
  const remove = useServerFn(removeCollaboratorFn);
  const key = ["collaborators", storyId];
  const { data, isLoading } = useQuery({ queryKey: key, queryFn: () => list({ data: { storyId } }) });
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const onErr = (e: Error) => toast.error(e.message);

  const [newRole, setNewRole] = useState<CollabRole>("co_author");
  const [handle, setHandle] = useState("");

  const createMut = useMutation({
    mutationFn: (v: { handle?: string; role: CollabRole }) =>
      invite({ data: { storyId, invites: [{ handle: v.handle, role: v.role }] } }),
    onSuccess: async (res, v) => {
      refresh();
      const r = res.invites[0];
      if (!r || r.status !== "pending") return toast.error("could not create the invite");
      if (v.handle) {
        setHandle("");
        toast.success(`${r.handle} got an in-app invite`);
      } else {
        const out = await shareInviteLink(r.token, storyTitle);
        if (out === "copied") toast.success("invite link created and copied");
      }
    },
    onError: onErr,
  });
  const revokeMut = useMutation({
    mutationFn: (id: string) => revoke({ data: { invitationId: id } }),
    onSuccess: () => { refresh(); toast.success("invite link turned off"); },
    onError: onErr,
  });
  const roleMut = useMutation({
    mutationFn: (v: { userId: string; role: CollabRole }) => setRole({ data: { storyId, ...v } }),
    onSuccess: refresh,
    onError: onErr,
  });
  const removeMut = useMutation({
    mutationFn: (userId: string) => remove({ data: { storyId, userId } }),
    onSuccess: refresh,
    onError: onErr,
  });

  const copy = async (token: string) => {
    const r = await shareInviteLink(token, storyTitle);
    if (r === "copied") toast.success("invite link copied");
    if (r === "failed") toast.error("couldn't copy the link");
  };

  const pending = (data?.invitations ?? []).filter(
    (i) => i.status === "pending" && new Date(i.expiresAt).getTime() > Date.now(),
  );
  const addHandle = () => {
    const raw = handle.trim().toLowerCase();
    const v = raw.startsWith("@") ? raw : `@${raw}`;
    if (!/^@[a-z0-9_-]{2,32}$/.test(v)) return toast.error("handles look like @name");
    createMut.mutate({ handle: v, role: newRole });
  };

  return (
    <div className="max-w-[480px] mx-auto w-full space-y-5 pb-[max(env(safe-area-inset-bottom),12px)]">
      <SheetHeader className="text-left">
        <SheetTitle className="font-serif text-xl">Collaborators</SheetTitle>
        <SheetDescription className="text-[12px] lowercase">
          invite by @handle, or make a link to send by whatsapp, discord or text.
        </SheetDescription>
      </SheetHeader>

      <section className="p-3 rounded-xl ring-1 ring-foreground/10 bg-foreground/[0.02] space-y-2">
        <div className="flex items-center gap-2 text-[11px] lowercase text-foreground/55">
          invite as
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as CollabRole)}
            className="bg-transparent text-foreground/85 outline-none cursor-pointer"
          >
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addHandle()}
            placeholder="@handle"
            className="min-w-0 bg-transparent outline-none text-[13px] lowercase placeholder:text-foreground/25"
          />
          <button
            onClick={addHandle}
            disabled={!handle.trim() || createMut.isPending}
            className="px-2.5 py-1 rounded-full bg-foreground text-background text-[11px] lowercase disabled:opacity-30"
          >
            invite
          </button>
        </div>
        <button
          onClick={() => createMut.mutate({ role: newRole })}
          disabled={createMut.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full ring-1 ring-foreground/15 text-[11px] lowercase text-foreground/75 hover:text-foreground disabled:opacity-40"
        >
          <Link2 className="size-3" /> create invite link
        </button>
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] tracking-widest uppercase text-foreground/40">active invites</h3>
        {isLoading ? (
          <p className="text-[11px] text-foreground/45 lowercase">loading…</p>
        ) : pending.length === 0 ? (
          <p className="text-[11px] text-foreground/45 lowercase">no open invites.</p>
        ) : (
          <ul className="space-y-1.5">
            {pending.map((i) => (
              <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-[12px] lowercase">
                <span className="min-w-0 truncate text-foreground/80">
                  {i.handle ?? "invite link"} · {ROLE_LABEL[i.role]}
                </span>
                <button onClick={() => copy(i.token)} className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-foreground text-background text-[10px]">
                  <Share2 className="size-3" /> send
                </button>
                <button
                  onClick={() => revokeMut.mutate(i.id)}
                  className="shrink-0 text-[10px] text-foreground/50 hover:text-foreground"
                >
                  revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-[10px] tracking-widest uppercase text-foreground/40">on the team</h3>
        {(data?.collaborators ?? []).length === 0 ? (
          <p className="text-[11px] text-foreground/45 lowercase">nobody has joined yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {data!.collaborators.map((c) => (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-[12px]">
                <span className="min-w-0 truncate text-foreground/85">{c.handle}</span>
                <select
                  value={c.role}
                  onChange={(e) => roleMut.mutate({ userId: c.userId, role: e.target.value as CollabRole })}
                  className="shrink-0 bg-transparent text-[11px] lowercase text-foreground/65 outline-none cursor-pointer"
                >
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
                <button
                  onClick={() => removeMut.mutate(c.userId)}
                  aria-label={`remove ${c.handle}`}
                  className="shrink-0 text-foreground/40 hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
