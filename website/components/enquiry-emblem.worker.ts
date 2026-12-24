import { createEmblem, type EmblemState } from './enquiry-emblem-scene';

let scene: ReturnType<typeof createEmblem> | undefined;
self.onmessage = ({ data }: MessageEvent<{ canvas?: OffscreenCanvas; state: EmblemState }>) => {
  if (data.canvas) {
    scene = createEmblem(data.canvas, data.state);
  } else {
    scene?.update(data.state);
  }
};
