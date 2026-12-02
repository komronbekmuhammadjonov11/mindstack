import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { type Editor, EditorContent, Extension, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Underline,
} from "lucide-react";
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { displaySrc, ImageTooLargeError, saveImage } from "@/shared/media";
import "./rich-text-editor.css";

/**
 * Images keep their `media:` src in the document (that is what gets saved), and the node view
 * shows the file from local storage instead.
 */
const MediaImage = Image.extend({
  addNodeView() {
    return ({ node }) => {
      const img = document.createElement("img");
      img.alt = String(node.attrs.alt ?? "");
      img.draggable = false;
      void displaySrc(String(node.attrs.src ?? "")).then((url) => {
        if (url) img.src = url;
      });
      return { dom: img };
    };
  },
});

function imageFiles(list: FileList | null | undefined): File[] {
  return [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
}

export interface RichTextEditorHandle {
  focus(): void;
  /** Wraps the selection (or inserts at the cursor) with the given text, e.g. cloze markers. */
  wrapSelection(before: string, after: string): void;
}

interface RichTextEditorProps {
  value: string;
  /** Receives HTML, or "" when the editor is empty. */
  onChange: (html: string) => void;
  placeholder?: string;
  labelId?: string;
  autoFocus?: boolean;
  /** Extra keyboard shortcuts in Tiptap notation (e.g. "Mod-Enter"). Return true when handled. */
  shortcuts?: Record<string, () => boolean>;
  /** Extra buttons appended to the toolbar. */
  toolbarExtra?: ReactNode;
  ref?: Ref<RichTextEditorHandle>;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  labelId,
  autoFocus,
  shortcuts = {},
  toolbarExtra,
  ref,
}: RichTextEditorProps) {
  const { t } = useTranslation();
  // The latest value we reported, so a parent echoing it back does not reset the cursor.
  const emitted = useRef(value);
  const editorRef = useRef<Editor | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function insertImages(files: File[]) {
    for (const file of files) {
      try {
        const src = await saveImage(file);
        editorRef.current?.chain().focus().setImage({ src, alt: "" }).run();
      } catch (error) {
        toast.error(
          t(error instanceof ImageTooLargeError ? "editor.imageTooLarge" : "editor.imageError"),
        );
      }
    }
  }

  const latest = useRef({ onChange, shortcuts, insertImages });
  useEffect(() => {
    latest.current = { onChange, shortcuts, insertImages };
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: false,
      }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      MediaImage.configure({ allowBase64: false }),
      Extension.create({
        name: "extraShortcuts",
        addKeyboardShortcuts: () =>
          Object.fromEntries(
            Object.keys(shortcuts).map((key) => [
              key,
              () => latest.current.shortcuts[key]?.() ?? false,
            ]),
          ),
      }),
    ],
    content: value,
    autofocus: autoFocus ? "end" : false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        class:
          "rich-text-editor min-h-20 px-3 py-2.5 text-base outline-none [&_img]:my-2 [&_img]:max-h-56 [&_img]:rounded-lg [&_img.ProseMirror-selectednode]:outline-3 [&_img.ProseMirror-selectednode]:outline-ring [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6",
        role: "textbox",
        "aria-multiline": "true",
        ...(labelId && { "aria-labelledby": labelId }),
      },
      handlePaste: (_view, event) => {
        const files = imageFiles(event.clipboardData?.files);
        if (files.length === 0) return false;
        event.preventDefault();
        void latest.current.insertImages(files);
        return true;
      },
      handleDrop: (_view, event) => {
        const files = imageFiles(event.dataTransfer?.files);
        if (files.length === 0) return false;
        event.preventDefault();
        void latest.current.insertImages(files);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.isEmpty ? "" : editor.getHTML();
      emitted.current = html;
      latest.current.onChange(html);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Follow outside changes to `value`, such as the form being cleared after a save.
  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => editor.commands.focus(),
      wrapSelection(before, after) {
        const { from, to, empty } = editor.state.selection;
        const chain = editor
          .chain()
          .focus()
          .insertContentAt(to, after)
          .insertContentAt(from, before);
        if (empty) chain.setTextSelection(from + before.length);
        chain.run();
      },
    }),
    [editor],
  );

  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      underline: current.isActive("underline"),
      bulletList: current.isActive("bulletList"),
      orderedList: current.isActive("orderedList"),
    }),
  });

  const buttons: { key: keyof typeof active; icon: LucideIcon; label: string; run: () => void }[] =
    [
      {
        key: "bold",
        icon: Bold,
        label: t("editor.bold"),
        run: () => editor.chain().focus().toggleBold().run(),
      },
      {
        key: "italic",
        icon: Italic,
        label: t("editor.italic"),
        run: () => editor.chain().focus().toggleItalic().run(),
      },
      {
        key: "underline",
        icon: Underline,
        label: t("editor.underline"),
        run: () => editor.chain().focus().toggleUnderline().run(),
      },
      {
        key: "bulletList",
        icon: List,
        label: t("editor.bulletList"),
        run: () => editor.chain().focus().toggleBulletList().run(),
      },
      {
        key: "orderedList",
        icon: ListOrdered,
        label: t("editor.orderedList"),
        run: () => editor.chain().focus().toggleOrderedList().run(),
      },
    ];

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
      <div
        role="toolbar"
        aria-label={t("editor.toolbar")}
        className="flex flex-wrap items-center gap-0.5 border-b border-input px-1 py-1"
      >
        {buttons.map(({ key, icon: Icon, label, run }) => (
          <button
            key={key}
            type="button"
            aria-label={label}
            aria-pressed={active[key]}
            title={label}
            // Keep the text selection when the button is pressed.
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
          >
            <Icon className="size-4" />
          </button>
        ))}
        <button
          type="button"
          aria-label={t("editor.image")}
          title={t("editor.image")}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => fileInput.current?.click()}
          className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ImagePlus className="size-4" />
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            void insertImages(imageFiles(event.target.files));
            event.target.value = "";
          }}
        />
        {toolbarExtra}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
