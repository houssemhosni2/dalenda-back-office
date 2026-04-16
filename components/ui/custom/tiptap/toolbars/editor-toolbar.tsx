import { Separator } from "@/components/ui/separator";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToolbarProvider } from "./toolbar-provider";
import { Editor } from "@tiptap/core";
import { UndoToolbar } from "./undo";
import { RedoToolbar } from "./redo";
import { HeadingsToolbar } from "./headings";
import { BlockquoteToolbar } from "./blockquote";
import { CodeToolbar } from "./code";
import { BoldToolbar } from "./bold";
import { ItalicToolbar } from "./italic";
import { UnderlineToolbar } from "./underline";
import { StrikeThroughToolbar } from "./strikethrough";
import { LinkToolbar } from "./link";
import { BulletListToolbar } from "./bullet-list";
import { OrderedListToolbar } from "./ordered-list";
import { HorizontalRuleToolbar } from "./horizontal-rule";
import { AlignmentTooolbar } from "./alignment";
import { ImagePlaceholderToolbar } from "./image-placeholder-toolbar";
import { ColorHighlightToolbar } from "./color-and-highlight";
import { SearchAndReplaceToolbar } from "./search-and-replace-toolbar";
import { CodeBlockToolbar } from "./code-block";

export const EditorToolbar = ({ editor }: { editor: Editor }) => {
  return (
    <div className="sticky top-0 z-20 w-full border-b bg-background">
      <ToolbarProvider editor={editor}>
        <TooltipProvider>
          {/* Row 1: History + Structure + Formatting */}
          <div className="flex items-center gap-1 px-2 py-1 flex-wrap">
            <UndoToolbar />
            <RedoToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <HeadingsToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <BoldToolbar />
            <ItalicToolbar />
            <UnderlineToolbar />
            <StrikeThroughToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <LinkToolbar />
            <CodeToolbar />
            <CodeBlockToolbar />
            <BlockquoteToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <BulletListToolbar />
            <OrderedListToolbar />
            <HorizontalRuleToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <AlignmentTooolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <ImagePlaceholderToolbar />
            <ColorHighlightToolbar />
            <Separator orientation="vertical" className="mx-0.5 h-6" />
            <SearchAndReplaceToolbar />
          </div>
        </TooltipProvider>
      </ToolbarProvider>
    </div>
  );
};
