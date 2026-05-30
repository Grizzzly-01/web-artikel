"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import {
  createTagAction,
  updateTagAction,
  deleteTagAction,
} from "@/lib/supabase/actions";
import { generateSlug } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "sonner";
import { Tags, Plus, Edit, Trash2, Search, Loader2 } from "lucide-react";
import { Tag } from "@/lib/types";

export default function TagsPage() {
  const supabase = createClient();

  const [tags, setTags] = React.useState<Tag[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  // Dialog states
  const [isOpen, setIsOpen] = React.useState(false);
  const [editingTag, setEditingTag] = React.useState<Tag | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    fetchTags();
  }, []);

  // Auto slug generation
  React.useEffect(() => {
    if (!editingTag && name) {
      setSlug(generateSlug(name));
    }
  }, [name, editingTag]);

  const fetchTags = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("tags")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      setTags(data || []);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat tag");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingTag(null);
    setName("");
    setSlug("");
    setIsOpen(true);
  };

  const handleOpenEdit = (tag: Tag) => {
    setEditingTag(tag);
    setName(tag.name);
    setSlug(tag.slug);
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus tag ini? Tag akan dihapus dari semua artikel yang menggunakannya.")) return;
    try {
      const res = await deleteTagAction(id);
      if (res.success) {
        toast.success("Tag berhasil dihapus.");
        fetchTags();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus tag");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error("Nama dan Slug wajib diisi.");
      return;
    }

    setIsSaving(true);
    try {
      let res;
      if (editingTag) {
        res = await updateTagAction(editingTag.id, name, slug);
      } else {
        res = await createTagAction(name, slug);
      }

      if (res.success) {
        toast.success(editingTag ? "Tag diperbarui." : "Tag dibuat.");
        setIsOpen(false);
        fetchTags();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan tag");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredTags = tags.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Tags className="h-6 w-6 text-primary" /> Manajemen Tag
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Kelola tag artikel untuk pemetaan topik berita secara spesifik.
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-1.5 cursor-pointer font-semibold shadow-sm">
          <Plus className="h-4 w-4" /> Tag Baru
        </Button>
      </div>

      {/* Toolbar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cari tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* List / Table */}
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
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Slug</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredTags.map((tag) => (
                  <tr key={tag.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-4 font-semibold">#{tag.name}</td>
                    <td className="px-5 py-4 font-mono text-xs text-muted-foreground">{tag.slug}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 cursor-pointer text-primary"
                          onClick={() => handleOpenEdit(tag)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 cursor-pointer text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(tag.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTags.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-5 py-12 text-center text-muted-foreground">
                      Tidak ada tag ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={editingTag ? "Edit Tag" : "Tag Baru"}
      >
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Nama Tag</label>
            <Input
              placeholder="Misal: artificial-intelligence, olahraga"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Slug (URL)</label>
            <Input
              placeholder="artificial-intelligence"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              className="font-mono text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" isLoading={isSaving} className="cursor-pointer">
              Simpan
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
