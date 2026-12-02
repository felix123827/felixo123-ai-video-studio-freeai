import React from 'react';

interface ResizeHandleProps {
  direction: 'vertical' | 'horizontal';
  onResize: (delta: number) => void;
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({ direction, onResize }) => {
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    let lastPos = direction === 'vertical' ? e.clientX : e.clientY;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const currentPos = direction === 'vertical' ? moveEvent.clientX : moveEvent.clientY;
      const delta = currentPos - lastPos;
      lastPos = currentPos;
      if (delta !== 0) onResize(delta);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (direction === 'vertical') {
    return (
      <div
        onMouseDown={handleMouseDown}
        title="Drag to resize panel"
        className="w-1.5 shrink-0 cursor-col-resize bg-[#111520] hover:bg-blue-500/50 active:bg-violet-500 transition-colors flex items-center justify-center group"
      >
        <div className="h-8 w-0.5 rounded-full bg-slate-700 group-hover:bg-blue-300" />
      </div>
    );
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      title="Drag to resize timeline"
      className="h-1.5 shrink-0 cursor-row-resize bg-[#111520] hover:bg-blue-500/50 active:bg-violet-500 transition-colors flex items-center justify-center group"
    >
      <div className="w-10 h-0.5 rounded-full bg-slate-700 group-hover:bg-blue-300" />
    </div>
  );
};
