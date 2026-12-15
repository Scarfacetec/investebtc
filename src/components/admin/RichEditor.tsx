import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo, Undo, Youtube as YT } from "lucide-react";
import { uploadImage, type EditorialPortal } from "@/lib/upload";
import { cn } from "@/lib/utils";

export function RichEditor({ value, onChange, portal }: { value: string; onChange: (html: string) => void; portal?: EditorialPortal }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false }),
      Link.configure({ openOnClick: false, protocols: ["https", "http", "mailto"] }),
      Image,
      Youtube.configure({ nocookie: true }),
    ],
    content: value,
    editorProps: { attributes: { class: "article-body min-h-[420px] p-4 outline-none" } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(value);
  }, [value, editor]);
  if (!editor) return <div className="min-h-[460px] rounded-sm border" />;

  const B = ({ on, active, children, label }: { on: () => void; active?: boolean; children: React.ReactNode; label: string }) => (
    <button type="button" title={label} aria-label={label} onClick={on} className={cn("rounded-sm p-2 hover:bg-muted", active && "bg-muted text-accent")}>{children}</button>
  );
  const addLink = () => {
    const url = window.prompt("Endereço do link (https://...)", editor.getAttributes("link")["href"] ?? "https://");
    if (url === null) return;
    if (!url) return editor.chain().focus().unsetLink().run();
    if (!/^(https?:|mailto:)/.test(url)) return toast.error("Use um link começando com https://");
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };
  const addVideo = () => {
    const url = window.prompt("Link do vídeo do YouTube");
    if (url) editor.commands.setYoutubeVideo({ src: url });
  };
  const addImage = async (f?: File) => {
    if (!f) return;
    try { const src = await uploadImage(f, "content", portal); editor.chain().focus().setImage({ src }).run(); }
    catch (e) { toast.error((e as Error).message); }
  };
  return (
    <div className="rounded-sm border bg-background">
      <div className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b bg-background p-1">
        <B label="Negrito" on={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")}><Bold className="h-4 w-4" /></B>
        <B label="Itálico" on={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")}><Italic className="h-4 w-4" /></B>
        <B label="Intertítulo" on={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive("heading", { level: 2 })}><Heading2 className="h-4 w-4" /></B>
        <B label="Subtítulo" on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive("heading", { level: 3 })}><Heading3 className="h-4 w-4" /></B>
        <B label="Lista" on={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")}><List className="h-4 w-4" /></B>
        <B label="Lista numerada" on={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")}><ListOrdered className="h-4 w-4" /></B>
        <B label="Citação" on={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")}><Quote className="h-4 w-4" /></B>
        <B label="Link" on={addLink} active={editor.isActive("link")}><Link2 className="h-4 w-4" /></B>
        <B label="Imagem" on={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" /></B>
        <B label="Vídeo do YouTube" on={addVideo}><YT className="h-4 w-4" /></B>
        <span className="mx-1 w-px bg-border" />
        <B label="Desfazer" on={() => editor.chain().focus().undo().run()}><Undo className="h-4 w-4" /></B>
        <B label="Refazer" on={() => editor.chain().focus().redo().run()}><Redo className="h-4 w-4" /></B>
      </div>
      <EditorContent editor={editor} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => addImage(e.target.files?.[0])} />
    </div>
  );
}
