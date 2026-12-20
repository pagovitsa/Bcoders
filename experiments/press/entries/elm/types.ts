export type Draft = {
  title: string;
  venue: string;
  art: number;
  palette: number;
  intensity: number;
  flyers: boolean;
};

export type Editor = {
  draft: Draft;
  change: (patch: Partial<Draft>) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  download: () => void;
  canUndo: boolean;
  canRedo: boolean;
  canReset: boolean;
  canDownload: boolean;
  notice: string;
};
