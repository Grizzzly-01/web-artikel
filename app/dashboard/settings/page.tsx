"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import { updateSiteSettingsAction } from "@/lib/supabase/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { toast } from "sonner";
import { Settings, User, Globe, Upload, Loader2 } from "lucide-react";
import { Profile, SiteSettings } from "@/lib/types";

export default function SettingsPage() {
  const supabase = createClient();

  const [activeTab, setActiveTab] = React.useState("profile");
  const [isLoading, setIsLoading] = React.useState(true);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [siteSettings, setSiteSettings] = React.useState<SiteSettings | null>(null);

  // Profile forms
  const [fullName, setFullName] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false);

  // Site forms
  const [siteName, setSiteName] = React.useState("");
  const [tagline, setTagline] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [autoModerate, setAutoModerate] = React.useState(false);
  const [metaTitle, setMetaTitle] = React.useState("");
  const [metaDescription, setMetaDescription] = React.useState("");
  const [ogImage, setOgImage] = React.useState("");
  const [isSavingSite, setIsSavingSite] = React.useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = React.useState(false);

  React.useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [profileRes, settingsRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data);
        setFullName(profileRes.data.full_name || "");
        setAvatarUrl(profileRes.data.avatar_url || "");
        setBio(profileRes.data.bio || "");
      }

      if (settingsRes.data) {
        setSiteSettings(settingsRes.data);
        setSiteName(settingsRes.data.site_name || "");
        setTagline(settingsRes.data.tagline || "");
        setLogoUrl(settingsRes.data.logo_url || "");
        setAutoModerate(settingsRes.data.auto_moderate_comments || false);
        setMetaTitle(settingsRes.data.meta_title || "");
        setMetaDescription(settingsRes.data.meta_description || "");
        setOgImage(settingsRes.data.og_image_url || "");
      }
    } catch (err: any) {
      toast.error("Gagal memuat data pengaturan.");
    } finally {
      setIsLoading(false);
    }
  };

  const uploadAvatar = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !profile) return;
      setIsUploadingAvatar(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `avatar-${profile.id}-${Date.now()}.${fileExt}`;
      try {
        const { error } = await supabase.storage
          .from("article-images")
          .upload(`avatars/${fileName}`, file, { upsert: true });
        if (error) throw error;
        const { data } = supabase.storage
          .from("article-images")
          .getPublicUrl(`avatars/${fileName}`);
        setAvatarUrl(data.publicUrl);
        toast.success("Foto profil berhasil diunggah!");
      } catch (err: any) {
        toast.error("Gagal mengunggah avatar: " + err.message);
      } finally {
        setIsUploadingAvatar(false);
      }
    };
    input.click();
  };

  const uploadLogo = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setIsUploadingLogo(true);
      const fileExt = file.name.split(".").pop();
      const fileName = `logo-${Date.now()}.${fileExt}`;
      try {
        const { error } = await supabase.storage
          .from("article-images")
          .upload(`assets/${fileName}`, file, { upsert: true });
        if (error) throw error;
        const { data } = supabase.storage
          .from("article-images")
          .getPublicUrl(`assets/${fileName}`);
        setLogoUrl(data.publicUrl);
        toast.success("Logo situs berhasil diunggah!");
      } catch (err: any) {
        toast.error("Gagal mengunggah logo: " + err.message);
      } finally {
        setIsUploadingLogo(false);
      }
    };
    input.click();
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !profile) return;
    setIsSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          avatar_url: avatarUrl || null,
          bio: bio || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);

      if (error) throw error;
      toast.success("Profil Anda berhasil disimpan.");
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan profil.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const saveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName.trim()) return;
    setIsSavingSite(true);
    try {
      const res = await updateSiteSettingsAction({
        site_name: siteName,
        tagline,
        logo_url: logoUrl || null,
        auto_moderate_comments: autoModerate,
        meta_title: metaTitle || null,
        meta_description: metaDescription || null,
        og_image_url: ogImage || null,
      });
      if (res.success) {
        toast.success("Pengaturan situs berhasil diperbarui.");
      } else {
        throw new Error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan pengaturan situs.");
    } finally {
      setIsSavingSite(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isEditorOrAdmin = profile && ["admin", "editor"].includes(profile.role);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" /> Pengaturan
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Kelola informasi profil pribadi Anda dan konfigurasi portal berita.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "profile", label: "Profil Saya" },
          ...(isEditorOrAdmin ? [{ id: "site", label: "Pengaturan Situs" }] : []),
        ]}
        activeTabId={activeTab}
        onChange={setActiveTab}
        className="mb-6"
      />

      {activeTab === "profile" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">Informasi Profil</CardTitle>
              <CardDescription>Perbarui detail personal dan biografi penulis Anda.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start pb-4 border-b border-border/50">
                  <div className="relative">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="h-20 w-20 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl">
                        {fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={isUploadingAvatar}
                      onClick={uploadAvatar}
                      className="absolute bottom-0 right-0 p-1.5 bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-colors shadow-md cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left">
                    <h3 className="font-semibold text-sm">Foto Profil</h3>
                    <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
                      Direkomendasikan foto persegi, format JPG/PNG, ukuran maks. 2MB.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Nama Lengkap</label>
                    <Input
                      placeholder="Nama Anda"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Biografi Singkat (Bio)</label>
                    <Textarea
                      placeholder="Tulis biografi singkat tentang Anda..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={4}
                    />
                  </div>
                </div>

                <Button type="submit" isLoading={isSavingProfile} className="cursor-pointer font-semibold">
                  Simpan Profil
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "site" && isEditorOrAdmin && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">Identitas Website</CardTitle>
              <CardDescription>Atur branding dasar portal berita ARNews.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSiteSettings} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Nama Website</label>
                    <Input
                      placeholder="ARNews"
                      value={siteName}
                      onChange={(e) => setSiteName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold">Tagline Website</label>
                    <Input
                      placeholder="Portal Berita Terpercaya"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold">Logo Situs</label>
                  <div className="flex items-center gap-3">
                    <Input
                      placeholder="https://..."
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      isLoading={isUploadingLogo}
                      onClick={uploadLogo}
                      className="cursor-pointer"
                    >
                      Upload Logo
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 border border-border rounded-lg bg-muted/20">
                  <div className="space-y-0.5 pr-4">
                    <h4 className="text-sm font-semibold">Otomatis Moderasi Komentar</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Jika diaktifkan, komentar pembaca akan langsung tayang tanpa perlu disetujui moderator.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoModerate}
                    onChange={(e) => setAutoModerate(e.target.checked)}
                    className="h-5 w-5 rounded border-border text-primary focus:ring-primary cursor-pointer shrink-0"
                  />
                </div>

                <div className="border-t border-border/50 pt-4 space-y-3">
                  <h3 className="text-sm font-bold">SEO Default Website</h3>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Meta Title Default</label>
                    <Input
                      placeholder="ARNews - Portal Berita Nasional"
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Meta Description Default</label>
                    <Textarea
                      placeholder="Berita terkini, teraktual, dan terpercaya..."
                      value={metaDescription}
                      onChange={(e) => setMetaDescription(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Default OG Image URL</label>
                    <Input
                      placeholder="https://..."
                      value={ogImage}
                      onChange={(e) => setOgImage(e.target.value)}
                    />
                  </div>
                </div>

                <Button type="submit" isLoading={isSavingSite} className="cursor-pointer font-semibold">
                  Simpan Pengaturan
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
