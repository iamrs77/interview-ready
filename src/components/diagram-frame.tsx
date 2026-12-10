'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Maximize2, X } from 'lucide-react';

/** Width and height of the diagram's viewBox, or undefined if it has none. */
function viewBoxSize(svg: string): { width: number; height: number } | undefined {
  const values = svg.match(/<svg[^>]*?\sviewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number);
  if (!values || values.length !== 4 || !(values[2] > 0) || !(values[3] > 0)) return undefined;
  return { width: values[2], height: values[3] };
}

/**
 * Shows the diagram, with a button (or a click on it) that opens it large on top of the page.
 * The large view is a native <dialog> opened with showModal(), like confirm-dialog.tsx: focus moves into it
 * and stays there, Esc closes it, and the page behind can't be used. A click anywhere closes it.
 */
export function DiagramFrame({ svg }: { svg: string }) {
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  // Mermaid writes style="max-width: 800px" on the <svg>. That inline style beats CSS classes,
  // so the large view uses a copy without it, which lets the diagram fill the screen.
  const naturalWidth = Number(svg.match(/max-width:\s*([\d.]+)px/)?.[1] ?? 0);
  const largeSvg = svg.replace(/(<svg[^>]*?)\sstyle="max-width:[^"]*"/, '$1');

  // On narrow screens, don't shrink a diagram below 70% of its real size (the text gets too small).
  // Wider diagrams scroll sideways instead.
  const minWidth = naturalWidth ? `${Math.round(naturalWidth * 0.7)}px` : '0px';

  const open = () => setExpanded(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (expanded && !dialog.open) dialog.showModal();
    if (!expanded && dialog.open) dialog.close();
    if (!expanded) return;
    // Stop the page behind from scrolling while the large view is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [expanded]);

  /*
   * Large view size. On big screens the whole diagram fits the box (as large as it can be).
   * On narrow screens (below md) fitting would make it smaller than on the page, so there it is shown at
   * least at its real size (the page shows it at most that big) and the box scrolls instead.
   */
  const box = viewBoxSize(largeSvg);
  const fitWidth = box ? `min(100%, calc((88vh - 2 * var(--pad)) * ${(box.width / box.height).toFixed(4)}))` : '100%';
  const realWidth = naturalWidth || box?.width || 0;
  const largeStyle = { '--fit-w': fitWidth, '--real-w': `${Math.round(realWidth)}px` } as CSSProperties;

  return (
    <>
      <div className="group relative my-6 rounded-xl border bg-fd-card p-5">
        <button
          ref={openButtonRef}
          type="button"
          onClick={open}
          aria-label="Open the diagram large"
          title="Open large"
          className="absolute right-2 top-2 z-10 rounded-md border bg-fd-card p-1.5 text-fd-muted-foreground opacity-80 transition hover:text-fd-foreground hover:opacity-100 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Maximize2 className="size-4" />
        </button>
        <div
          onClick={open}
          style={{ '--diagram-min-width': minWidth } as CSSProperties}
          className="cursor-zoom-in overflow-x-auto [&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto [&_svg]:max-w-full [&_svg]:min-w-[var(--diagram-min-width)]"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>

      {/*
        The <dialog> covers the whole screen and is see-through: its ::backdrop dims the page, and the white
        box sits in the middle. `open:flex`, not `flex`: a display class would show the dialog while closed.
      */}
      <dialog
        ref={dialogRef}
        aria-label="Diagram"
        // Esc, the close button and clicks all end here: keep the state in sync and put focus back on the button.
        onClose={() => {
          setExpanded(false);
          openButtonRef.current?.focus({ preventScroll: true });
        }}
        // A click around the box lands on the <dialog> itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-0 h-full max-h-none w-full max-w-none cursor-zoom-out items-center justify-center overflow-hidden border-0 bg-transparent p-4 text-fd-foreground open:flex backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        {expanded && (
          <>
            {/* First in the dialog, so it gets focus when the dialog opens. */}
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="absolute right-5 top-5 z-10 rounded-md bg-fd-card p-2 text-fd-muted-foreground shadow hover:text-fd-foreground"
            >
              <X className="size-5" />
            </button>
            <div
              onClick={() => dialogRef.current?.close()}
              className="flex h-[88vh] w-[94vw] overflow-auto rounded-xl bg-fd-card p-(--pad) shadow-xl [--pad:0.75rem] sm:[--pad:1.5rem]"
            >
              <div
                style={largeStyle}
                className="m-auto w-(--fit-w) shrink-0 max-md:w-[max(var(--fit-w),var(--real-w))] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full [&_svg]:max-w-none"
                dangerouslySetInnerHTML={{ __html: largeSvg }}
              />
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
