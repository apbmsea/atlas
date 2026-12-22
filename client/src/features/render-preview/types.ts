export type RenderStreamState = {
  connection: 'connecting' | 'open' | 'reconnecting' | 'closed';
  busy: boolean;
  retryAfterMs: number | null;
  angleStepDeg: number | null;

  modelId: string | null;

  frameUrl: string | null;  
  lastFrameAt: number | null;

  bytesReceived: number;
  dropped: number;
};

export type RenderStreamDeps = {
  buildWsUrl: (modelId: string) => string;
};

export type RenderViewerProps = { height?: number };
