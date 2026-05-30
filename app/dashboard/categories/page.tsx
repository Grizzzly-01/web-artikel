"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from "@/lib/supabase/actions";
import { generateSlug } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardContent } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "sonner";
import { FolderOpen, Plus, Edit, Trash2, Search, Loader2 } from "lucide-react";
import { Category } from "@/lib/types";

export default function CategoriesPage() {
  const supabase = createClient();

  const [categories, setCategories] = React.useState<Category[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  // Dialog states
  const [isOpen, setIsOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    fetchCategories();
  }, []);

  // Auto slug generation
  React.useEffect(() => {
    if (!editingCategory && name) {
      setSlug(generateSlug(name));
    }
  }, [name, editingCategory]);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      setCategories(data || []);
    } catch (err: any) {
      toast.error(err.message || "Gagal memuat kategori");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setName("");
    setSlug("");
    setDescription("");
    setIsOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setIsOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Yakin ingin menghapus kategori ini? Semua artikel dalam kategori ini mungkin kehilangan kategorinya.")) return;
    try {
      const res = await deleteCategoryAction(id);
      if (res.success) {
        toast.success("Kategori berhasil dihapus.");
        fetchCategories();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus kategori");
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
      if (editingCategory) {
        res = await updateCategoryAction(editingCategory.id, name, slug, description || null);
      } else {
        res = await createCategoryAction(name, slug, description || null);
      }

      if (res.success) {
        toast.success(editingCategory ? "Kategori diperbarui." : "Kategori dibuat.");
        setIsOpen(false);
        fetchCategories();
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan kategori");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <FolderOpen className="h-6 w-6 text-primary" /> Manajemen Kategori
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Kelola kategori artikel untuk mempermudah navigasi pembaca.
          </p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-1.5 cursor-pointer font-semibold shadow-sm">
          <Plus className="h-4 w-4" /> Kategori Baru
        </Button>
      </div>

      {/* Toolbar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cari kategori..."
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
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Deskripsi</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-4 font-semibold">{cat.name}</td>
                    <td className="px-5 py-4 font-mono text-xs text-muted-foreground">{cat.slug}</td>
                    <td className="px-5 py-4 text-muted-foreground hidden sm:table-cell max-w-xs truncate">
                      {cat.description || "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 cursor-pointer text-primary"
                          onClick={() => handleOpenEdit(cat)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 cursor-pointer text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(cat.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredCategories.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-muted-foreground">
                      Tidak ada kategori ditemukan.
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
        title={editingCategory ? "Edit Kategori" : "Kategori Baru"}
      >
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Nama Kategori</label>
            <Input
              placeholder="Misal: Teknologi, Olahraga"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Slug (URL)</label>
            <Input
              placeholder="teknologi"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold">Deskripsi</label>
            <Textarea
              placeholder="Deskripsi singkat kategori..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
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
