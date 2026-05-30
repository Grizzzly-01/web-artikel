"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import { updateUserRoleAction } from "@/lib/supabase/actions";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { toast } from "sonner";
import { Users, Shield, Search, Loader2 } from "lucide-react";
import { Profile } from "@/lib/types";

export default function UsersPage() {
  const supabase = createClient();

  const [users, setUsers] = React.useState<Profile[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [updatingUserId, setUpdatingUserId] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat pengguna");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: "admin" | "editor" | "author") => {
    if (!confirm(`Ubah role pengguna ini menjadi "${newRole}"?`)) return;
    setUpdatingUserId(userId);
    try {
      const res = await updateUserRoleAction(userId, newRole);
      if (res.success) {
        toast.success("Role berhasil diperbarui.");
        fetchUsers();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengubah role");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const filteredUsers = users.filter((u) =>
    (u.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    if (role === "admin") return <Badge className="bg-red-500 hover:bg-red-500/90 text-white font-semibold">Admin</Badge>;
    if (role === "editor") return <Badge className="bg-blue-500 hover:bg-blue-500/90 text-white font-semibold">Editor</Badge>;
    return <Badge variant="secondary" className="font-semibold">Author</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" /> Manajemen Pengguna
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Atur hak akses/role (Admin, Editor, Author) dari penulis atau kontributor website.
        </p>
      </div>

      {/* Toolbar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cari nama pengguna..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* User list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nama</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Bergabung</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Role Sekarang</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Ubah Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.full_name || ""}
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                            {user.full_name?.charAt(0).toUpperCase() || "U"}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold">{user.full_name || "Tanpa Nama"}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-xs">{user.bio || "No bio"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground hidden md:table-cell text-xs">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="px-5 py-4">{getRoleBadge(user.role)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end">
                        <Select
                          value={user.role}
                          disabled={updatingUserId === user.id}
                          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleRoleChange(user.id, e.target.value as any)}
                          className="w-32 h-8.5 py-1 text-xs"
                          options={[
                            { label: "Author", value: "author" },
                            { label: "Editor", value: "editor" },
                            { label: "Admin", value: "admin" },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                      Tidak ada pengguna ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
