import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateListDialog } from "@/components/create-list-dialog";
import { CreateFolderDialog } from "@/components/create-folder-dialog";
import { ListTodo, Folder, Plus } from "lucide-react";
import type { SpaceWithLists } from "@shared/schema";

export default function SpaceView() {
  const params = useParams();
  const spaceId = params.id as string;
  const [createListOpen, setCreateListOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: space, isLoading } = useQuery<SpaceWithLists>({
    queryKey: ["/api/spaces", spaceId],
    enabled: !!spaceId,
  });

  const breadcrumbs = space
    ? [
        { label: "Workspace", href: "/" },
        { label: space.name },
      ]
    : [];

  const allLists = [
    ...(space?.lists || []),
    ...(space?.folders?.flatMap((f) => f.lists || []) || []),
  ];

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={breadcrumbs} />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold mb-2">{space?.name || "Space"}</h1>
              <p className="text-muted-foreground">
                Manage your lists and folders in this space
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="gap-2" 
                onClick={() => setCreateFolderOpen(true)}
                data-testid="button-add-folder"
              >
                <Folder className="h-4 w-4" />
                New Folder
              </Button>
              <Button 
                className="gap-2" 
                onClick={() => setCreateListOpen(true)}
                data-testid="button-add-list"
              >
                <Plus className="h-4 w-4" />
                New List
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          ) : allLists.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No lists yet"
              description="Create your first list to start organizing tasks"
              actionLabel="Create List"
              onAction={() => setCreateListOpen(true)}
            />
          ) : (
            <div className="space-y-6">
              {space?.lists && space.lists.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold mb-3">Lists</h2>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {space.lists.map((list) => (
                      <Link key={list.id} href={`/list/${list.id}`}>
                        <a>
                          <Card className="p-6 hover-elevate h-full" data-testid={`card-list-${list.id}`}>
                            <div className="flex items-start gap-3">
                              <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                                <ListTodo className="h-5 w-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold mb-1 truncate">{list.name}</h3>
                                <p className="text-sm text-muted-foreground">
                                  Click to view tasks
                                </p>
                              </div>
                            </div>
                          </Card>
                        </a>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {space?.folders && space.folders.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold mb-3">Folders</h2>
                  <div className="space-y-4">
                    {space.folders.map((folder) => (
                      <div key={folder.id}>
                        <div className="flex items-center gap-2 mb-3">
                          <Folder className="h-4 w-4 text-muted-foreground" />
                          <h3 className="font-semibold">{folder.name}</h3>
                        </div>
                        {folder.lists && folder.lists.length > 0 && (
                          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {folder.lists.map((list) => (
                              <Link key={list.id} href={`/list/${list.id}`}>
                                <a>
                                  <Card className="p-6 hover-elevate" data-testid={`card-list-${list.id}`}>
                                    <div className="flex items-start gap-3">
                                      <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                                        <ListTodo className="h-5 w-5 text-primary" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold mb-1 truncate">{list.name}</h3>
                                        <p className="text-sm text-muted-foreground">
                                          Click to view tasks
                                        </p>
                                      </div>
                                    </div>
                                  </Card>
                                </a>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {workspace && (
        <>
          <CreateListDialog
            open={createListOpen}
            onOpenChange={setCreateListOpen}
            spaceId={spaceId}
            workspaceId={workspace.id}
          />
          <CreateFolderDialog
            open={createFolderOpen}
            onOpenChange={setCreateFolderOpen}
            spaceId={spaceId}
            workspaceId={workspace.id}
          />
        </>
      )}
    </div>
  );
}
