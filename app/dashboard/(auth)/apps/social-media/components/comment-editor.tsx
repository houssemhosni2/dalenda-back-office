"use client";
import "@/components/ui/custom/tiptap/tiptap.css";
import { cn } from "@/lib/utils";
import { useEditor, EditorContent, type Extension } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered, Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";

const extensions = [
  StarterKit.configure({
    orderedList: { HTMLAttributes: { class: "list-decimal" } },
    bulletList: { HTMLAttributes: { class: "list-disc" } },
    heading: false,
    horizontalRule: false,
    blockquote: false,
  }),
  Underline,
  Placeholder.configure({
    emptyNodeClass: "is-editor-empty",
    placeholder: "Add a comment...",
    includeChildren: false,
  }),
];

interface CommentEditorProps {
  onSubmit: (html: string) => void;
  placeholder?: string;
  className?: string;
  submitLabel?: string;
  disabled?: boolean;
}

export function CommentEditor({ onSubmit, placeholder, className, submitLabel = "Post", disabled }: CommentEditorProps) {
    const [isEmpty, setIsEmpty] = useState(true);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: (placeholder
      ? [
          ...extensions.filter((e) => (e as any).name !== "placeholder"),
          Placeholder.configure({
            emptyNodeClass: "is-editor-empty",
            placeholder,
            includeChildren: false,
          }),
        ]
      : extensions) as Extension[],
    content: "",
    editorProps: {
      attributes: {
        class: "max-w-full focus:outline-none text-sm min-h-[2rem] px-3 py-2",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;

    const updateHandler = () => {
      setIsEmpty(editor.isEmpty);
    };

    editor.on("update", updateHandler);

    return () => {
      editor.off("update", updateHandler);
    };
  }, [editor]);

  const handleSubmit = useCallback(() => {
    if (!editor || editor.isEmpty) return;
    const html = editor.getHTML();
    onSubmit(html);
    editor.commands.clearContent();
  }, [editor, onSubmit]);

  // Submit on Enter (without shift)
  useEffect(() => {
    if (!editor) return;
    const handler = ({ event }: { event: KeyboardEvent }) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        handleSubmit();
        return true;
      }
      return false;
    };
    editor.on("keydown" as any, handler);
    return () => {
      editor.off("keydown" as any, handler);
    };
  }, [editor, handleSubmit]);

  if (!editor) return null;

  const tools = [
    { icon: Bold, action: () => (editor.chain().focus() as any).toggleBold().run(), active: editor.isActive("bold"), label: "Bold" },
    { icon: Italic, action: () => (editor.chain().focus() as any).toggleItalic().run(), active: editor.isActive("italic"), label: "Italic" },
    { icon: UnderlineIcon, action: () => (editor.chain().focus() as any).toggleUnderline().run(), active: editor.isActive("underline"), label: "Underline" },
    { icon: Strikethrough, action: () => (editor.chain().focus() as any).toggleStrike().run(), active: editor.isActive("strike"), label: "Strikethrough" },
    { icon: Code, action: () => (editor.chain().focus() as any).toggleCode().run(), active: editor.isActive("code"), label: "Code" },
    { icon: List, action: () => (editor.chain().focus() as any).toggleBulletList().run(), active: editor.isActive("bulletList"), label: "Bullet list" },
    { icon: ListOrdered, action: () => (editor.chain().focus() as any).toggleOrderedList().run(), active: editor.isActive("orderedList"), label: "Ordered list" },
  ];

  return (
    <div className={cn("overflow-hidden rounded-lg border", className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 border-b px-1 py-0.5">
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            className={cn(
              "text-muted-foreground hover:bg-accent hover:text-foreground rounded p-1 transition-colors",
              tool.active && "bg-accent text-foreground"
            )}
            onClick={tool.action}
            onMouseDown={(e) => e.preventDefault()}>
            <tool.icon className="size-3.5" />
          </button>
        ))}
        <div className="flex-1" />
        <Button
          size="sm"
          variant="ghost"
          className="h-6 text-xs"
          disabled={isEmpty || disabled}
          onClick={handleSubmit}>
          {submitLabel}
        </Button>
      </div>
      {/* Editor */}
      <EditorContent editor={editor} className="comment-editor max-h-32 overflow-y-auto" />
    </div>
  );
}
