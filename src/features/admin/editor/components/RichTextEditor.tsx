"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extensions";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { Dialog } from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { formInputClass } from "@/components/admin/FormParts";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES, useUploadImage } from "@/features/admin/uploads/hooks";
import { ApiError } from "@/lib/api/errors";
import { compressImage } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

/** Link schemes the backend's sanitizer keeps (config/purifier.php: http, https, mailto, tel). */
const LINK_PATTERN = /^(https?:\/\/[^\s]+|mailto:[^\s@]+@[^\s@]+|tel:\+?[\d\s-]{4,})$/i;

/**
 * A rich text field (static pages, product descriptions). Forms use it through LazyRichTextEditor. Offers only what the backend's HTML
 * sanitizer keeps: h2 / h3, bold, italic, underline, strike, lists, quote, line, links, images
 * (uploaded with purpose "editor", whose URL goes in the HTML as is) and text alignment. The server
 * cleans the HTML again on save. An empty editor gives "". `dir` follows the content's language.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  dir,
  placeholder,
  invalid,
  labelledBy,
}: {
  id: string;
  value: string;
  onChange: (html: string) => void;
  dir: "rtl" | "ltr";
  placeholder?: string;
  invalid?: boolean;
  /** The id of the visible label: the editor is a contenteditable box, not an input. */
  labelledBy?: string;
}) {
  const t = useTranslations("Editor");
  const editor = useEditor({
    // Rendered in the browser only: the server markup would not match the editor's.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["mailto", "tel"] },
      }),
      Image.configure({ inline: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        dir,
        role: "textbox",
        "aria-multiline": "true",
        "aria-invalid": invalid ? "true" : "false",
        ...(labelledBy ? { "aria-labelledby": labelledBy } : {}),
        class: "rich-text min-h-64 px-4 py-3 focus-visible:outline-none",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? "" : current.getHTML()),
  });

  // A new value from outside (the server's cleaned HTML after saving) replaces the content.
  // Next keeps a left page hidden and Tiptap destroys its editor meanwhile: on the way back these
  // effects first see the destroyed one, then run again with the new editor.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (value !== current) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setOptions({ editorProps: { attributes: { ...editor.options.editorProps.attributes, "aria-invalid": invalid ? "true" : "false" } } });
  }, [editor, invalid]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg bg-background ring-1 ring-input focus-within:ring-3 focus-within:ring-ring/50",
        invalid && "ring-destructive focus-within:ring-destructive/30",
      )}
    >
      {editor ? <Toolbar editor={editor} dir={dir} /> : <div className="h-11 border-b bg-muted/40" aria-label={t("loading")} />}
      {editor ? <EditorContent editor={editor} /> : <div className="min-h-64" />}
    </div>
  );
}

function Toolbar({ editor, dir }: { editor: Editor; dir: "rtl" | "ltr" }) {
  const t = useTranslations("Editor");
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      right: e.isActive({ textAlign: "right" }),
      center: e.isActive({ textAlign: "center" }),
      left: e.isActive({ textAlign: "left" }),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();
  // Alignment buttons in reading order: the start side first.
  const aligns = [
    { key: "right", icon: AlignRight, label: t("alignRight"), active: state.right, run: () => chain().toggleTextAlign("right").run() },
    { key: "center", icon: AlignCenter, label: t("alignCenter"), active: state.center, run: () => chain().toggleTextAlign("center").run() },
    { key: "left", icon: AlignLeft, label: t("alignLeft"), active: state.left, run: () => chain().toggleTextAlign("left").run() },
  ];
  if (dir === "ltr") aligns.reverse();

  return (
    <div role="toolbar" aria-label={t("toolbar")} className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1">
      <Tool icon={Heading2} label={t("h2")} active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <Tool icon={Heading3} label={t("h3")} active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      <Divider />
      <Tool icon={Bold} label={t("bold")} active={state.bold} onClick={() => chain().toggleBold().run()} />
      <Tool icon={Italic} label={t("italic")} active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <Tool icon={Underline} label={t("underline")} active={state.underline} onClick={() => chain().toggleUnderline().run()} />
      <Tool icon={Strikethrough} label={t("strike")} active={state.strike} onClick={() => chain().toggleStrike().run()} />
      <Divider />
      <Tool icon={List} label={t("bullet")} active={state.bullet} onClick={() => chain().toggleBulletList().run()} />
      <Tool icon={ListOrdered} label={t("ordered")} active={state.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <Tool icon={Quote} label={t("quote")} active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
      <Tool icon={Minus} label={t("line")} onClick={() => chain().setHorizontalRule().run()} />
      <Divider />
      {aligns.map((align) => (
        <Tool key={align.key} icon={align.icon} label={align.label} active={align.active} onClick={align.run} />
      ))}
      <Divider />
      <LinkTool editor={editor} active={state.link} />
      <ImageTool editor={editor} />
      <Divider />
      <Tool icon={Undo2} label={t("undo")} disabled={!state.undo} onClick={() => chain().undo().run()} mirror />
      <Tool icon={Redo2} label={t("redo")} disabled={!state.redo} onClick={() => chain().redo().run()} mirror />
    </div>
  );
}

function Tool({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
  mirror,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  /** Directional icons (undo / redo) point the other way in RTL. */
  mirror?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      // Keep the text selection: a mouse down on a button would move the focus out of the editor.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-md text-foreground transition-colors duration-200 hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:text-muted-foreground",
        active && "bg-brand-soft text-primary hover:bg-brand-soft",
      )}
    >
      <Icon className={cn("size-4.5", mirror && "rtl:-scale-x-100")} aria-hidden />
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="mx-0.5 h-6 w-px bg-foreground/10" />;
}

/** Add, change or remove the link on the selected text. */
function LinkTool({ editor, active }: { editor: Editor; active: boolean }) {
  const t = useTranslations("Editor");
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | undefined>();

  function start() {
    setUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setError(undefined);
    setOpen(true);
  }

  function save() {
    const href = url.trim();
    if (href === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setOpen(false);
      return;
    }
    if (!LINK_PATTERN.test(href)) {
      setError(t("linkInvalid"));
      return;
    }
    const chain = editor.chain().focus().extendMarkRange("link");
    // No text selected: the link's address becomes its text.
    if (editor.state.selection.empty && !active) chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    setOpen(false);
  }

  return (
    <>
      <Tool icon={Link2} label={t("link")} active={active} onClick={start} />
      <Dialog open={open} onOpenChange={setOpen}>
        <ActionDialog
          title={t("linkTitle")}
          description={t("linkText")}
          submitLabel={t("linkSave")}
          busy={false}
          error={undefined}
          onSubmit={save}
        >
          <div className="grid gap-1.5">
            <Input
              type="text"
              dir="ltr"
              inputMode="url"
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://"
              aria-label={t("linkLabel")}
              aria-invalid={!!error}
              className={formInputClass}
            />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        </ActionDialog>
      </Dialog>
    </>
  );
}

/** Make a picture smaller, upload it (purpose "editor") and put it at the cursor. */
function ImageTool({ editor }: { editor: Editor }) {
  const t = useTranslations("Editor");
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImage("editor");
  const [problem, setProblem] = useState<string | undefined>();
  const [compressing, setCompressing] = useState(false);
  const busy = compressing || upload.isPending;

  async function pick(original: File | undefined) {
    if (!original) return;
    setProblem(undefined);
    if (!(UPLOAD_TYPES as readonly string[]).includes(original.type)) return setProblem(t("imageType"));
    setCompressing(true);
    const file = await compressImage(original);
    setCompressing(false);
    if (file.size > UPLOAD_MAX_BYTES) return setProblem(t("imageSize"));
    upload.mutate(file, {
      onSuccess: (uploaded) => editor.chain().focus().setImage({ src: uploaded.url, alt: "" }).run(),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setProblem(apiError.fieldErrors.file?.[0] ?? (apiError.message || t("imageError")));
      },
    });
  }

  return (
    <>
      <Tool icon={busy ? LoaderCircle : ImagePlus} label={busy ? t("imageUploading") : t("image")} disabled={busy} onClick={() => input.current?.click()} />
      <input
        ref={input}
        type="file"
        accept={UPLOAD_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {problem ? (
        <span role="alert" className="basis-full px-2 py-1 text-sm text-destructive">
          {problem}
        </span>
      ) : null}
    </>
  );
}
