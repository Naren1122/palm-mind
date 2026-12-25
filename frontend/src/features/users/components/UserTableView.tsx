"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AdminAccessDenied } from "@/components/layout/AdminAccessDenied";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/features/auth/auth_store";
import type { AuthUser } from "@/features/auth/auth_types";
import { formatShortDate, getInitials } from "@/lib/format_utils";
import type { UserRole } from "@/types/api_types";
import { useUserMutations, useUsersList } from "../use_users";
import { DeleteUserDialog } from "./DeleteUserDialog";
import { EditUserDialog } from "./UserFormDialog";

export function UserTableView() {
  const currentUser = useAuthStore((state) => state.user);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [page, setPage] = useState(1);

  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AuthUser | null>(null);

  const { deleteUserMutation } = useUserMutations();

  // Debounce search input to reduce API round trips
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useUsersList({
    page,
    limit: 10,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(roleFilter !== "all" ? { role: roleFilter } : {}),
  });

  if (currentUser && currentUser.role !== "admin") {
    return (
      <AdminAccessDenied message="Only administrators can manage workspace users." />
    );
  }

  const users = data?.users ?? [];
  const pagination = data?.pagination;

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await deleteUserMutation.mutateAsync(deletingUser.id);
      setDeletingUser(null);
    } catch {
      // Error toast already shown
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Filters & Table Card */}
      <div className="rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name or email..."
              aria-label="Search users"
              className="h-9 rounded-[9px] bg-surface-secondary pl-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value as UserRole | "all");
                setPage(1);
              }}
              className="h-9 rounded-[9px] border border-input bg-surface-secondary px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="user">Members</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-destructive">Failed to load users.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="rounded-[9px]"
            >
              Retry
            </Button>
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">
              No users found
            </p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search or role filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-surface-secondary/50 hover:bg-surface-secondary/50">
                  <TableHead className="font-semibold">User</TableHead>
                  <TableHead className="font-semibold">Role</TableHead>
                  <TableHead className="font-semibold">Email Status</TableHead>
                  <TableHead className="font-semibold">Joined</TableHead>
                  <TableHead className="text-right font-semibold">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((member) => (
                  <TableRow
                    key={member.id}
                    className="hover:bg-surface-secondary/40 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 shrink-0">
                          <AvatarFallback className="bg-primary-light text-primary text-xs font-semibold">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {member.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={`rounded-full capitalize text-xs font-medium ${member.role === "admin"
                          ? "bg-primary-light text-primary"
                          : "bg-surface-secondary text-text-secondary"
                          }`}
                      >
                        {member.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {member.isEmailVerified ? (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-success/12 text-success text-xs font-medium"
                        >
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="rounded-full bg-warning/15 text-warning text-xs font-medium"
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-text-secondary whitespace-nowrap">
                      {formatShortDate(member.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${member.name}`}
                          onClick={() => setEditingUser(member)}
                          className="h-8 w-8 rounded-lg text-text-secondary hover:bg-primary-light hover:text-primary"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={
                            currentUser?.id === member.id &&
                            currentUser?.role === "admin"
                          }
                          title={
                            currentUser?.id === member.id &&
                              currentUser?.role === "admin"
                              ? "Admins cannot delete their own account"
                              : `Delete ${member.name}`
                          }
                          aria-label={`Delete ${member.name}`}
                          onClick={() => setDeletingUser(member)}
                          className="h-8 w-8 rounded-lg text-text-secondary hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-text-secondary">
            <span className="tabular-nums">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="h-8 rounded-[9px]"
              >
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                }
                className="h-8 rounded-[9px]"
              >
                Next
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <EditUserDialog
        user={editingUser}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      />
      <DeleteUserDialog
        user={deletingUser}
        isPending={deleteUserMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
