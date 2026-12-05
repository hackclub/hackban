import { type api, type RouterOutputs } from "~/trpc/react";

type Utils = ReturnType<typeof api.useUtils>;
type Starred = RouterOutputs["board"]["starred"][number];

/**
 * Optimistically add a board to (or drop it from) the Starred boards list, so
 * the home page and the header's Starred menu change as soon as you click.
 * Adding needs the board's workspace; without it the refetch fills it in.
 */
export function setStarredCache(
  utils: Utils,
  b: { id: string; name: string; background: string; bgImage: string | null; workspace?: Starred["workspace"] },
  starred: boolean,
) {
  utils.board.starred.setData(undefined, (list) => {
    if (!list) return list;
    const rest = list.filter((x) => x.id !== b.id);
    if (!starred) return rest;
    const workspace = b.workspace ?? workspaceOf(utils, b.id);
    if (!workspace) return list;
    const entry: Starred = { id: b.id, name: b.name, background: b.background, bgImage: b.bgImage, workspace, starred: true };
    // Roughly the server's order (by name); the refetch settles any difference.
    return [...rest, entry].sort((x, y) => x.name.localeCompare(y.name));
  });
}

function workspaceOf(utils: Utils, boardId: string): Starred["workspace"] | undefined {
  const ws = utils.workspace.list.getData()?.find((w) => w.boards.some((x) => x.id === boardId));
  if (ws) return { id: ws.id, name: ws.name };
  return utils.board.guestBoards.getData()?.find((x) => x.id === boardId)?.workspace;
}
