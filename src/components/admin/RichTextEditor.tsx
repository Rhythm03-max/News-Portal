"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  Underline,
  Undo2,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "bg-brand text-white hover:bg-brand-dark"
          : "hover:bg-[#f0ece6]"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />;
}

export default function RichTextEditor({
  value,
  onChange,
  disabled = false,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastEmitted = useRef(value);
  const onChangeRef = useRef(onChange);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    content: value,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
        },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({
        placeholder: "সংবাদের মূল অংশ এখানে লিখুন...",
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    editorProps: {
      attributes: {
        class: "article-body ProseMirror",
      },
    },
    onUpdate: ({ editor: current }) => {
      const html = current.getHTML();
      lastEmitted.current = html;
      onChangeRef.current(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmitted.current) return;
    if (value === editor.getHTML()) {
      lastEmitted.current = value;
      return;
    }
    editor.commands.setContent(value || "", { emitUpdate: false });
    lastEmitted.current = value;
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  const pickImage = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onImageSelected = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = "";
      if (!file || !editor) return;

      setUploadError(null);
      setUploading(true);
      try {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/admin/upload", {
          method: "POST",
          body: form,
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          media?: { url?: string; alt?: string | null };
        };
        if (!response.ok || !data.media?.url) {
          setUploadError(data.error || "ছবি আপলোড করা যায়নি।");
          return;
        }
        editor
          .chain()
          .focus()
          .setImage({ src: data.media.url, alt: data.media.alt ?? "" })
          .run();
      } catch {
        setUploadError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      } finally {
        setUploading(false);
      }
    },
    [editor],
  );

  const setLink = useCallback(() => {
    if (!editor) return;
    const previous = (editor.getAttributes("link").href as string) || "";
    const input = window.prompt("লিংকের ঠিকানা দিন", previous || "https://");
    if (input === null) return;
    const url = input.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url })
      .run();
  }, [editor]);

  if (!editor) {
    return (
      <div className="rounded-xl border border-line bg-white">
        <div className="flex h-12 items-center gap-2 border-b border-line px-4 text-xs text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          এডিটর লোড হচ্ছে...
        </div>
        <div className="min-h-[420px] animate-pulse bg-[#faf8f4]" />
      </div>
    );
  }

  const iconClass = "h-4 w-4";

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/10">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-[#faf8f4] px-2.5 py-2">
        <ToolbarButton
          label="পূর্বাবস্থা (Undo)"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="পুনরায় (Redo)"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 className={iconClass} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="সাধারণ অনুচ্ছেদ"
          active={editor.isActive("paragraph")}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <span className="text-xs font-bold">P</span>
        </ToolbarButton>
        <ToolbarButton
          label="উপশিরোনাম (H2)"
          active={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="উপশিরোনাম (H3)"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
        >
          <Heading3 className={iconClass} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="গাঢ়"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="বাঁকা"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="আন্ডারলাইন"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="কাটা দাগ"
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className={iconClass} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="বুলেট তালিকা"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="সংখ্যাযুক্ত তালিকা"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="উদ্ধৃতি"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="বিভাজক রেখা"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className={iconClass} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="বাম দিকে সারিবদ্ধ"
          active={editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
        >
          <TextAlignStart className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="মাঝ বরাবর"
          active={editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
        >
          <TextAlignCenter className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="ডান দিকে সারিবদ্ধ"
          active={editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
        >
          <TextAlignEnd className={iconClass} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="লিংক যোগ করুন"
          active={editor.isActive("link")}
          onClick={setLink}
        >
          <Link2 className={iconClass} />
        </ToolbarButton>
        <ToolbarButton
          label="ছবি যোগ করুন"
          disabled={uploading}
          onClick={pickImage}
        >
          {uploading ? (
            <Loader2 className={`${iconClass} animate-spin`} />
          ) : (
            <ImagePlus className={iconClass} />
          )}
        </ToolbarButton>
        <ToolbarButton
          label="ফরম্যাটিং মুছুন"
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting className={iconClass} />
        </ToolbarButton>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="hidden"
          onChange={onImageSelected}
        />
      </div>

      {uploadError ? (
        <p className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-800">
          {uploadError}
        </p>
      ) : null}

      <EditorContent editor={editor} />
    </div>
  );
}
